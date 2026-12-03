# form.hwpx 의 동의서 중첩 표 「□ 동의」를 ■로 바꿔 form_ok.hwpx 로 저장 (fill.mjs 앞 단계)
import zipfile
zi = zipfile.ZipFile('form.hwpx'); zo = zipfile.ZipFile('form_ok.hwpx', 'w')
for it in zi.infolist():
    d = zi.read(it.filename)
    if it.filename == 'Contents/section0.xml':
        t = d.decode('utf-8'); assert '<hp:t> □ </hp:t>' in t
        d = t.replace('<hp:t> □ </hp:t>', '<hp:t> ■ </hp:t>', 1).encode('utf-8')
    zo.writestr(it, d, compress_type=zipfile.ZIP_STORED if it.filename == 'mimetype' else zipfile.ZIP_DEFLATED)
zo.close()
