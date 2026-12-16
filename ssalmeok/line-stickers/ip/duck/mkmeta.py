"""제목·설명·태그 파일을 만들고 글자 수와 태그 목록 일치를 검사한다."""
import json
from pathlib import Path
D=Path(__file__).parent
P=lambda n,o:(D/n).write_text(json.dumps(o,ensure_ascii=False,indent=1),encoding='utf8')
listing={"duck1":{
"ja":["カモダ部長とぴよ山 毎日のお仕事敬語","いつも眠そうなカモダ部長と、社員証が大きすぎる新人ひよこのぴよ山。承知しました、確認いたします、お疲れさまです、お先に失礼しますなど、職場で毎日使える敬語スタンプ24個です。文字なしも6個入り。"],
"en":["Boss Kamoda & Piyoyama: Work Japanese","A sleepy mallard boss and a tiny rookie chick with a far too big ID badge. 24 polite Japanese stickers for everyday office chats, 6 without text."],
"ko":["오리 부장과 병아리 신입: 매일 쓰는 업무 존댓말","늘 졸린 청둥오리 부장과 너무 큰 사원증을 목에 건 의욕 넘치는 병아리 신입. 알겠습니다, 확인하겠습니다, 수고하십니다, 먼저 가 보겠습니다 등 직장에서 매일 쓰는 일본어 존댓말 스티커 24개. 글자 없는 그림도 6개 들어 있어요."],
"zh-TW":["鴨田部長與小雞啾山 每日職場敬語","總是睡不飽的綠頭鴨部長，和掛著超大員工證、幹勁滿滿的新人小雞。收錄「了解」「我來確認」「辛苦了」「先告辭了」等每天上班都用得到的日文敬語貼圖共24張，其中6張無文字。"],
"category":"Cute / Bird 계열(없으면 Other)","ai":"AI was used","creator":"Nudi Studio"}}
tags={"duck1":[
"承知,了解,わかった,はーい,OK,任せろ,ぺこり","よろしく,お願いします,お手数おかけします,ぺこり,頼む","おつかれさま,感謝,休憩,ごゆっくり,どうぞ,助かる","申し訳ない,ごめんなさい,謝る,反省,ぺこり,しまった","ふむふむ,考える,仕事中,了解,真面目,わかった",
"遅刻,急ぐ,焦る,慌てる,ダッシュ,走る,ごめんなさい,申し訳ない","よしよし,偉い,慰める,どんまい,照れる,和む,安心","疲れた,限界,ぐったり,だらだら,しんどい,休憩,バテる","仕事中,忙しい,真面目,眠い,連絡,すやすや","ありがとう,感謝,感激,嬉しい,照れる,助かる,うるうる",
"退勤,今帰る,さようなら,またね,バイバイ,おつかれさま","任せろ,一生懸命,頑張る,気合,仕事中,大丈夫","問題ない,OK,承認,賛成,大丈夫,YES,もちろん","仕事中,連絡,今,寒い,こたつ,冬","もぐもぐ,ごはん,食べる,空腹,休憩,そわそわ,腹ペコ",
"のんびり,休憩,ごゆっくり,連絡,まったり,幸せ","確かに,ふむふむ,なるほど,わかった,了解,連絡","びっくり,驚く,え？,まさか,衝撃,！？,どうしよう,慌てる","おはよう,元気,出勤,やっほー,起きる,にっこり","急ぐ,走る,ダッシュ,任せろ,頑張る,今いく,マッハ",
"ちょっと待った,忙しい,焦る,仕事中,困る,限界","お願いします,お手数おかけします,頼む,よろしく,うるうる,不安","泣く,号泣,悲しい,えーん,涙,辛い（つらい）,ぐすん","寝る,眠い,すやすや,おやすみ,爆睡,疲れた"]}
known=set()
for f in ('tags.json','tags_next.json'):
    for v in json.loads((D.parents[1]/f).read_text(encoding='utf8')).values():
        for t in v: known|=set(t.split(','))
assert len(tags["duck1"])==24
for i,t in enumerate(tags["duck1"],1):
    t=t.split(','); assert len(t)<=9 and len(set(t))==len(t) and not set(t)-known,(i,set(t)-known)
for k,v in listing["duck1"].items():
    if isinstance(v,list): print(k,len(v[0]),len(v[1])); assert len(v[0])<=40 and len(v[1])<=160
P('listing.json',listing); P('tags.json',tags); print('ok')
