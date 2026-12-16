/**
 * 通过 fetch 将远程文件转换为 Blob 后下载。
 * 不直接把 OSS 跨域签名地址交给 a.href，避免浏览器忽略 download 属性，
 * 尤其是 PDF 被浏览器当作在线文档打开。
 */
export async function downloadFileByUrl(url, fileName = '文件') {
  if (!url) throw new Error('下载地址为空')

  const response = await fetch(url, {
    method: 'GET',
    mode: 'cors',
    credentials: 'omit',
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(`文件下载失败（HTTP ${response.status}）`)
  }

  // 统一使用通用二进制 MIME，避免 PDF 等文件触发浏览器内置预览。
  const blob = new Blob([await response.arrayBuffer()], {
    type: 'application/octet-stream',
  })
  const name = String(fileName || '文件').split(/[\\/]/).pop() || '文件'

  // 兼容旧版 Microsoft 浏览器。
  if (typeof window !== 'undefined' && window.navigator?.msSaveOrOpenBlob) {
    window.navigator.msSaveOrOpenBlob(blob, name)
    return
  }

  const blobUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = name
  link.style.display = 'none'
  link.setAttribute('aria-hidden', 'true')
  document.body.appendChild(link)
  link.click()
  link.remove()

  // 延迟释放，给浏览器足够时间读取 Blob URL。
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500)
}
