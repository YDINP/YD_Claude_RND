#!/bin/bash
# rsslog.sh — 태블릿2 봇 메모리(워킹셋·전용) 30분마다 기록(12/15 17:0x 코디 sgbot 811MB 점검). 끄려면 D:/Temp/freecash-work/t2/rss.stop
D=D:/Temp/freecash-work/t2; rm -f $D/rss.stop
while [ ! -f $D/rss.stop ]; do
  powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | ?{ \$_.CommandLine -match 'sgbot|gmbot' } | %{ '{0} {1} ws={2}MB priv={3}MB' -f (Get-Date -f 'MM/dd HH:mm'), (\$_.CommandLine -replace '.*(sgbot|gmbot).*','\$1'), [int](\$_.WorkingSetSize/1MB), [int](\$_.PrivatePageCount/1MB) }" >> $D/rss.log
  for i in $(seq 1 180); do [ -f $D/rss.stop ] && break; sleep 10; done
done
