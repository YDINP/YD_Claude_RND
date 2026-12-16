# 광고·스토어가 앞에 있는지 판정(모든 봇 공용). 12/16 17:03 bytedance(TTFullScreen…) 광고가 이름 목록에 없어 광고 위를 눌렀음 → «게임 본 화면이 아니면 전부 광고»로 뒤집음
import subprocess
PKGS = 'puzzle.merge.camp.high|com.spcomes.mergepeko|potatoplay.supermarketaffairs|disneysolitairedreams|com.android.vending'
OK = r'topActivity=ComponentInfo\{(puzzle.merge.camp.high/com.singular.unitybridge.SingularUnityActivity|com.spcomes.mergepeko/com.unity3d.player.UnityPlayerActivity|com.potatoplay.supermarketaffairs/com.potatoplay.unitysdk.MainActivity|com.superplaystudios.disneysolitairedreams/[A-Za-z0-9_.]*DominoMainActivity)\}'
SH = f"am stack list 2>/dev/null | grep -E '{PKGS}' | grep visible=true | grep -qvE '{OK}'"  # 기기 안에서 쓰는 조건식: 광고·스토어가 보이면 참
def front(adb='adb', only=''):  # only='mergepeko' 처럼 주면 그 게임만
    c = SH.replace(f"grep -E '{PKGS}'", f"grep '{only}'") if only else SH
    try: return 'AD' in (subprocess.run([adb, 'shell', f'{c} && echo AD'], capture_output=True, text=True, errors='ignore', timeout=20).stdout or '')
    except subprocess.TimeoutExpired: return False
