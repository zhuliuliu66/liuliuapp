在此目录放置中文字体文件以供 PDF 生成使用，避免中文乱码。

支持文件名（任选其一）：
- NotoSansSC-Regular.otf（推荐，开源免费）
- SourceHanSansCN-Regular.otf（开源）
- msyh.ttf（微软雅黑，需注意许可证）

使用步骤：
1. 下载上述字体文件并放入本目录。
2. 重新上传并部署 `outbound-order` 云函数。
3. 在页面点击“导出PDF”，即可正常显示中文。

提示：
- PDFKit 不支持 `.ttc` 字体集合文件，请使用 `.otf` 或 `.ttf`。
- 推荐使用 Noto Sans SC（Google Noto 字体），以避免版权问题。