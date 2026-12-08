#!/bin/bash
# Run any command against TABLET 2 only.
#   t2.sh adb shell input keyevent KEYCODE_HOME
#   t2.sh bash ssalmeok/rewards/freecash/scripts/tapq.sh 365 792 3
#   t2.sh python ssalmeok/rewards/freecash/scripts/watch.py 1800 left
# Tablet 2 lives on its own adb server (port 5038). The default server (5037)
# belongs to the tablet-1 session, so a bare `adb` would hit tablet 1.
here="$(cd "$(dirname "$0")" && pwd)"
export ANDROID_ADB_SERVER_PORT=5038
export ANDROID_SERIAL="$(tr -d '\r\n' < "$here/serial.txt")"
exec "$@"
