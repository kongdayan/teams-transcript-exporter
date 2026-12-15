# SharePoint Stream 录音音频流解析笔记

[返回中文首页](../README.zh-CN.md)

本文记录对 SharePoint Stream（Teams 会议录制）音频流的解析过程与实现细节（所有租户、路径、文件名及密钥均已脱敏），作为「音频导出」功能的实现参考。请只对本人有权访问的录制使用。

脱敏样本：`<meeting-recording>.mp4`（`<tenant>-my.sharepoint.com/personal/<user>/Documents/Recordings/`）

## 结论速览

| 项目 | 值 |
| --- | --- |
| 容器/编码 | fMP4（init + media segments），音频 AAC-LC 16 kHz mono |
| 分片接口 | `GET .../items/<itemId>/oneDrive.transcode?...&part=initsegment\|mediasegment&track=audio...` |
| 清单接口 | `GET https://<region>-mediap.svc.ms/transform/videomanifest?...&format=dash&part=index` → `application/dash+xml` |
| 加密方案 | `urn:mpeg:dash:sea:aes128-cbc:2013`，**AES-128-CBC**，整段密文直接解密（标准 PKCS#7 填充，每片独立） |
| 密钥接口 | MPD 的 `sea:CryptoPeriod keyUriTemplate` → `.../transform/VideoProtectionKey?...&kid=...` |
| 密钥形态 | 16 字节原始二进制（`application/octet-stream`） |
| IV | MPD `sea:CryptoPeriod/@IV="0x…"`，所有分片共用同一个 IV |
| 分段 | `SegmentTemplate timescale="16000"` + `SegmentTimeline`；样本共 881 个音频分片，总时长 5299.008 s |
| 密钥 ID | 响应头 `x-segment-encryption-key-id`（格式如 `<hex>.<id>.<rev>`） |
| 密钥 / IV | 16 字节原始密钥 / 16 字节十六进制 IV（每次录制独立，从 MPD 与密钥接口动态获取） |

解密后的音频与 MPD `mediaPresentationDuration="PT0H0M5299.008S"` 完全一致：AAC 16 kHz mono，5299.008 s，`ffmpeg` 全量解码通过，`volumedetect` 平均 −21.0 dB、峰值 0.0 dB。

## 请求链路（浏览器播放时）

1. 页面（`/personal/<user>/_layouts/15/stream.aspx?id=...`）拿到文件元数据，请求
   `/_api_cached/v2.1/drives/<driveId>/items/<itemId>/oneDrive.transcode?version=Published&P1=...&P2=...&P3=1&P4=<签名>...`
   拿到加密的 init/media 分片。
2. 同时请求 media 服务：
   `https://<region>1-mediap.svc.ms/transform/videomanifest?provider=spo&farmid=...&docid=<docId 签名>...&format=dash&action=Access&part=index&...`
   需要请求头 `X-SPOPacToken`（页面 JS 生成，带过期时间）；响应头含 `x-segment-encryption-key-id`、`nonencryptedplayback: 0`。
3. 解析 MPD 中的音频 `AdaptationSet`，按 `CryptoPeriod/@keyUriTemplate` 请求
   `https://<region>1-mediap.svc.ms/transform/VideoProtectionKey?...&kid=...`
   （带同一个 `X-SPOPacToken` 头，**不带 Cookie**，`credentials: 'omit'`），返回 16 字节 Key。
4. 按 `SegmentTemplate` 计算分片 URL，下载加密分片，用 Key + IV 做 AES-128-CBC 解密，按 SegmentTimeline 顺序拼接成 fMP4。

### MPD 关键片段（节选）

```xml
<MPD ... mediaPresentationDuration="PT0H0M5299.008S">
  <BaseURL>https://<tenant>-my.sharepoint.com/_api_cached/v2.1/drives/.../items/.../</BaseURL>
  <Period>
    <AdaptationSet id="0" contentType="audio" mimeType="audio/mp4" codecs="mp4a.40.2">
      <ContentProtection schemeIdUri="urn:mpeg:dash:sea:2012">
        <sea:SegmentEncryption schemeIdUri="urn:mpeg:dash:sea:aes128-cbc:2013" />
        <sea:KeySystem keySystemUri="urn:mpeg:dash:sea:keysys:http:2013" />
        <sea:CryptoPeriod keyUriTemplate="https://<region>1-mediap.svc.ms/transform/VideoProtectionKey?...&amp;kid=..." IV="0x00112233445566778899AABBCCDDEEFF" />
      </ContentProtection>
      <SegmentTemplate timescale="16000"
        initialization="oneDrive.transcode?...&amp;part=initsegment&amp;track=audio&amp;quality=$RepresentationID$&amp;..."
        media="oneDrive.transcode?...&amp;part=mediasegment&amp;track=audio&amp;quality=$RepresentationID$&amp;segmentTime=$Time$&amp;...">
        <SegmentTimeline>
          <S d="96256" r="879" />
          <S d="78848" />
        </SegmentTimeline>
      </SegmentTemplate>
      <Representation id="audcopy" audioSamplingRate="16000" bandwidth="192000" codecs="mp4a.40.2" />
    </AdaptationSet>
    ...
  </Period>
</MPD>
```

## 解密规则

- 算法：AES-128-CBC；同一 `CryptoPeriod` 下所有分片复用 MPD 给出的同一个 IV。
- 每个分片是**整段密文**，含标准 PKCS#7 填充：Node 用 `decipher.update(enc) + decipher.final()` 即可（`final()` 会校验并去掉填充）；浏览器 WebCrypto 直接用 `crypto.subtle.decrypt({ name: "AES-CBC", iv }, key, enc)`，同样自动去填充。
- 解密片段校验：init 解出 `ftyp`（+ `moov`）；媒体分片以 `moof` 开头（`mfhd` 序列号递增）。
- 拼接顺序：`init` + 按 `SegmentTimeline` 展开的 `S`（`d` 重复 `r+1` 次）对应 `$Time$` 的分片，顺序拼接即标准 fMP4（`.m4a`）。
- `$Time$` 是 timescale（16000）刻度下的累计时间，**不是**微秒；首片为 0。
- `$RepresentationID$` 必须替换为实际 Representation id（样本为 `audcopy`）。

## 踩坑记录

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 分片 401 `{"error":{"code":"unauthenticated"}}` | 把 `<tenant>.sharepoint.com` 与 `<tenant>-my.sharepoint.com` 的同名 Cookie（`FedAuth`、`SPA_RT`、`rtFa`）一起发送导致重复 | 只发送请求主机（`<tenant>-my.sharepoint.com`）与父域 `.sharepoint.com` 下的 Cookie；或直接复用页面上下文 `fetch(..., {credentials:'include'})` |
| 分片 400/401 | URL 模板未替换 `$RepresentationID$` / `$Time$` | 解析模板后先替换占位符 |
| 密钥接口 400/401 | 缺少 `X-SPOPacToken`，或带上了 Cookie | 从 manifest 请求头复制 `X-SPOPacToken`，`credentials: 'omit'` |
| 浏览器里能播但 Node 下载 401 | 原因同上：Cookie 头与浏览器实际发送的不一致（同名 Cookie 重复）。可用 CDP `Fetch.enable` 抓请求确认浏览器实际发送的 Cookie 名单 | 按域名精确过滤 Cookie |
| 直接抓页面 `<video>.currentSrc` 得到 `blob:` | 播放器用 MSE 把解密后的分片喂给 `<video>` | 从 Network 抓 `videomanifest` 与 `oneDrive.transcode` |
| 用户脚本里已捕获清单但刷新后仍提示「请先播放或刷新」 | 页面加载过程中会重写 URL 的 `referrerScenario` 参数，按完整 URL/标题比对的异步清单响应会被丢弃 | 按录音标识（`id` 查询参数）而非完整 URL/标题判断清单归属，必要时在响应到达时再取当前标识 |

## 复现步骤

1. Chrome 启动时开启远程调试（端口记录在 `~/Library/Application Support/Google/Chrome/DevToolsActivePort`，或使用 Pi 的 `launch_browser`）。
2. 用 CDP 附着到 `stream.aspx` 页面 target，`Network.enable` + `Page.reload`：
   - 捕获 `videomanifest` 的请求 URL、`X-SPOPacToken` 头与响应体（MPD）；
   - 捕获 `oneDrive.transcode` 请求（确认 URL 参数与 Cookie 行为）。
3. 解析 MPD（XML）：
   - 取音频 `AdaptationSet id="0"`；
   - `BaseURL` + `SegmentTemplate/@initialization` / `@media`；
   - `CryptoPeriod/@keyUriTemplate` 与 `@IV`；
   - 展开 `SegmentTimeline` 得到 881 个 `$Time$`。
4. `fetch(keyUrl, { headers: { 'X-SPOPacToken': token } , credentials: 'omit' })` 取 16 字节 Key。
5. 取浏览器 Cookie（CDP `Network.getAllCookies`），**按请求主机精确过滤**后并发下载分片（并发 8 即可，单次全量约数分钟／几十 MB）。
6. 用 `node:crypto` `createDecipheriv('aes-128-cbc', key, iv)` 逐片解密，校验首 8 字节 box 类型，按顺序写入 `init + segments` → `.m4a`。
7. 验证：
   ```bash
   ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,sample_rate,channels -of json output.m4a
   ffmpeg -v error -xerror -i output.m4a -f null -
   ffmpeg -v info -i output.m4a -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume"
   ```

本地实验产物目录 `out/` 已加入 `.gitignore`，不会进入版本库。

## 用户脚本中的实现

已在 `teams-transcript-export.user.js` 中集成音频导出与三行折叠悬浮栏：

- 在 `window.fetch`（含 `Request` 对象请求头）与 `XMLHttpRequest` Hook 中捕获 `videomanifest` 响应（MPD）与 `X-SPOPacToken`，按 `id` / `UniqueId` 查询参数识别录音。
- 三行折叠悬浮栏：收缩为悬浮球（支持后台进度环）；展开后为顶栏拖拽锚点 + 文字记录行（展开可选 TXT/VTT/JSON 多选与按发言人拆分）+ 音频行（展开可选 M4A/WAV 格式、并发数 4/6/8 及流信息摘要）。
- 音频导出支持 AES-128-CBC 加密流与无加密 DASH 音频流；支持取消、失败即时中止并发 worker、429 `Retry-After` 退避、Wake Lock 防休眠与 6 国语言文案。
- 测试：`test/audio.test.cjs` 覆盖 MPD 解析、AES-CBC 解密、无加密流、并发中止、按发言人拆分与 WAV PCM 编码。

后续仍需考虑：超长会议（4 小时以上）流式落盘降低内存峰值、一键组合导出与导出历史记录、以及非 AES-CBC 硬件 DRM（PlayReady/Widevine）场景的明确降级。
