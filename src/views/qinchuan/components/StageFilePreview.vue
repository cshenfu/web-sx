<template>
  <el-dialog
    :model-value="visible"
    :title="file?.fileName || '文件预览'"
    width="80%"
    top="5vh"
    append-to-body
    destroy-on-close
    @close="close"
  >
    <div v-loading="loading" class="stage-file-preview-body">
      <iframe v-if="pdfSrc" :src="pdfSrc" class="stage-file-preview-iframe" frameborder="0" />
      <div v-else-if="docxReady" ref="docxContainer" class="stage-file-preview-docx" />
      <div v-else-if="loading" class="stage-file-preview-placeholder">正在加载文件…</div>
    </div>
    <template #footer>
      <el-button @click="close">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch, nextTick, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { renderAsync } from 'docx-preview'
import { getTempUrlSX } from '@/api/modules/upload'
import { useOssUpload } from '@/components/ossClient/index'

const props = defineProps({
  visible: { type: Boolean, default: false },
  file: { type: Object, default: null },
})
const emit = defineEmits(['update:visible'])
const ossUpload = useOssUpload()
const loading = ref(false)
const pdfSrc = ref('')
const docxReady = ref(false)
const docxContainer = ref(null)

function close() {
  emit('update:visible', false)
}

function clearPreview() {
  if (pdfSrc.value) URL.revokeObjectURL(pdfSrc.value)
  pdfSrc.value = ''
  docxReady.value = false
  if (docxContainer.value) docxContainer.value.innerHTML = ''
}

async function resolveUrl(path) {
  try {
    const result = await getTempUrlSX(path)
    const url = typeof result === 'string'
      ? result
      : result?.url || result?.tempUrl || result?.data?.url || result?.data?.tempUrl
        || (typeof result?.data === 'string' ? result.data : '')
    if (url) return url
  } catch (error) {
    console.warn('[stage-preview] 获取临时预览地址失败，回退 OSS 签名地址:', error)
  }
  return await ossUpload.getFileUrl(path)
}

async function openPreview() {
  const file = props.file
  const path = file?.filePath || file?.url
  if (!path) {
    ElMessage.warning('该文件缺少预览路径')
    close()
    return
  }

  loading.value = true
  clearPreview()
  try {
    const url = await resolveUrl(path)
    if (!url) throw new Error('获取预览地址失败')
    const ext = String(file.fileSuffix || file.fileName || path)
      .split('?')[0].split('#')[0].split('.').pop().toLowerCase()

    if (ext === 'pdf') {
      const response = await fetch(url, { mode: 'cors' })
      if (!response.ok) throw new Error('PDF 文件读取失败')
      pdfSrc.value = URL.createObjectURL(new Blob([await response.blob()], { type: 'application/pdf' }))
    } else if (ext === 'docx') {
      docxReady.value = true
      await nextTick()
      const response = await fetch(url, { mode: 'cors' })
      if (!response.ok) throw new Error('DOCX 文件读取失败')
      const blob = await response.blob()
      if (!docxContainer.value) throw new Error('DOCX 预览容器未就绪')
      await renderAsync(blob, docxContainer.value, undefined, {
        className: 'docx-preview',
        inWrapper: true,
        ignoreLastRenderedPageBreak: true,
        experimental: true,
        useBase64URL: true,
        breakPages: true,
      })
      docxReady.value = true
    } else if (ext === 'doc') {
      window.open(`https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(url)}`, '_blank', 'noopener')
      close()
    } else {
      window.open(url, '_blank', 'noopener')
      close()
    }
  } catch (error) {
    console.error('[stage-preview] 文件预览失败:', error)
    ElMessage.warning(error?.message || '文件预览失败')
    close()
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.visible, props.file?.filePath, props.file?.url, props.file?.fileName, props.file?.fileSuffix],
  ([visible]) => {
    if (visible) openPreview()
    else clearPreview()
  },
  { immediate: true }
)

onUnmounted(clearPreview)
</script>

<style scoped>
.stage-file-preview-body {
  height: 75vh;
  overflow: auto;
  padding: 8px;
  box-sizing: border-box;
  background: #f5f6f8;
}
.stage-file-preview-iframe {
  width: 100%;
  height: 100%;
  min-height: 70vh;
  border: 0;
  background: #fff;
}
.stage-file-preview-docx {
  min-height: 70vh;
  padding: 16px;
  background: #fff;
}
.stage-file-preview-placeholder {
  padding: 24px;
  color: #909399;
  text-align: center;
}
</style>
