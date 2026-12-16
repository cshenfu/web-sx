/**
 * 下载 Blob，使用通用二进制 MIME，避免 PDF 等格式被浏览器内置预览器接管。
 */
export function downloadBlobFile(blob, fileName = '文件') {
  if (!(blob instanceof Blob)) throw new Error('下载文件内容无效')
  const name = String(fileName || '文件').split(/[\\/]/).pop() || '文件'

  if (typeof window !== 'undefined' && window.navigator?.msSaveOrOpenBlob) {
    window.navigator.msSaveOrOpenBlob(blob, name)
    return
  }

  const downloadBlob = blob.type === 'application/octet-stream'
    ? blob
    : new Blob([blob], { type: 'application/octet-stream' })
  const blobUrl = URL.createObjectURL(downloadBlob)
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = name
  link.style.display = 'none'
  link.setAttribute('aria-hidden', 'true')
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500)
}

/**
 * 通过 fetch 将远程文件转换为 Blob 后下载。
 * 不直接把 OSS 跨域签名地址交给 a.href，避免浏览器忽略 download 属性。
 */
export async function downloadFileByUrl(url, fileName = '文件') {
  if (!url) throw new Error('下载地址为空')
  const response = await fetch(url, {
    method: 'GET',
    mode: 'cors',
    credentials: 'omit',
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`文件下载失败（HTTP ${response.status}）`)
  const blob = new Blob([await response.arrayBuffer()], {
    type: 'application/octet-stream',
  })
  downloadBlobFile(blob, fileName)
}
