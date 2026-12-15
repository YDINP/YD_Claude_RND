"""Persistent Windows OCR adapter; scores are None because WinRT provides none.

readtext accepts an OpenCV BGR array or an image path. Results use EasyOCR's
([top-left, top-right, bottom-right, bottom-left], text, confidence) shape.
Do not use the adapter as a payment guard without independent verification.
"""
import base64
import json
import os
import subprocess
import tempfile
import threading
import uuid

import cv2

_SERVER = r'''
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType=WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) { throw 'No Windows OCR language available' }
while ($null -ne ($path = [Console]::In.ReadLine())) {
  $stream = $null; $bitmap = $null
  try {
    $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
    $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $words = @($result.Lines | ForEach-Object { $_.Words } | ForEach-Object { $r = $_.BoundingRect; @{ text=$_.Text; x=$r.X; y=$r.Y; w=$r.Width; h=$r.Height } })
    $out = @{ok=$true; words=$words} | ConvertTo-Json -Depth 5 -Compress
  } catch { $out = @{ok=$false; error=$_.Exception.Message} | ConvertTo-Json -Compress }
  finally { if ($bitmap) { $bitmap.Dispose() }; if ($stream) { $stream.Dispose() } }
  [Console]::Out.WriteLine($out); [Console]::Out.Flush()
}
'''


class Reader:
    def __init__(self, timeout=30):
        self.timeout = timeout
        self._lock = threading.Lock()
        encoded = base64.b64encode(_SERVER.encode('utf-16le')).decode('ascii')
        self._proc = subprocess.Popen(
            ['powershell', '-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            encoding='utf-8', bufsize=1, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))

    def readtext(self, image, detail=1, scale=1.0):
        if isinstance(image, (str, os.PathLike)):
            image = cv2.imdecode(__import__('numpy').fromfile(os.fspath(image), dtype='uint8'), cv2.IMREAD_COLOR)
        if image is None or image.size == 0 or scale <= 0:
            raise ValueError('Invalid image or scale')
        if scale != 1:
            image = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
        # Unique filename prevents WinRT file-cache reuse between requests.
        path = os.path.join(tempfile.gettempdir(), 'winocr_' + uuid.uuid4().hex + '.png')
        ok, encoded = cv2.imencode('.png', image)
        if not ok:
            raise ValueError('Could not encode image')
        encoded.tofile(path)
        try:
            with self._lock:
                if self._proc.poll() is not None:
                    raise RuntimeError('Windows OCR server exited')
                self._proc.stdin.write(path + '\n'); self._proc.stdin.flush()
                response = []
                thread = threading.Thread(target=lambda: response.append(self._proc.stdout.readline()), daemon=True)
                thread.start(); thread.join(self.timeout)
                if thread.is_alive():
                    self.close()
                    raise TimeoutError('Windows OCR timed out; reader closed')
                if not response or not response[0]:
                    raise RuntimeError('Windows OCR server returned no response')
                data = json.loads(response[0])
                if not data['ok']:
                    raise RuntimeError(data['error'])
            out = []
            for word in data['words']:
                x, y, w, h = (word[k] / scale for k in ('x', 'y', 'w', 'h'))
                box = [[x, y], [x+w, y], [x+w, y+h], [x, y+h]]
                out.append((box, word['text'], None))
            return out if detail else [row[1] for row in out]
        finally:
            try: os.remove(path)
            except OSError: pass

    def close(self):
        if self._proc.poll() is None:
            self._proc.terminate()
            try: self._proc.wait(timeout=3)
            except subprocess.TimeoutExpired: self._proc.kill(); self._proc.wait()

    def __enter__(self): return self
    def __exit__(self, *_): self.close()
