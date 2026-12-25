// m31-2 추가: 바닥글 «바로가기» 위젯의 테크·개발 링크 → 계산기. 되돌리기는 node revert.mjs front
import { api, keep, purge } from './wp.mjs';
const ID = 'custom_html-3';
const w = await api(`wp/v2/widgets/${ID}?context=edit`);
const raw = w.instance.raw;
const OLD = '<li><a href="https://mungge.com/category/%ed%85%8c%ed%81%ac%c2%b7%ea%b0%9c%eb%b0%9c/">테크·개발</a></li>';
if (raw.content.includes(OLD)) {
  keep('front', 'widgets', ID, { instance: { raw } });
  await api(`wp/v2/widgets/${ID}`, { instance: { raw: { ...raw, content: raw.content.replace(OLD, '<li><a href="https://mungge.com/tools/">계산기</a></li>') } } });
  console.log('바닥글 위젯 교체');
  await purge();
}
