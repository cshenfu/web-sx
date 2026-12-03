<template>
    <div class="upload-content">
      <div class="upload-item">
        <el-upload
          ref="uploadRef"
          action=""
          :accept="accept"
          :show-file-list="false"
          v-model:file-list="fileList"
          :name="name"
          :list-type="listType"
          :multiple="multiple"
          :limit="maxCount"
          :disabled="props.disabled"
          class="avatar-uploader"
          :http-request="customRequest"
          :before-upload="beforeUpload"
          :on-exceed="handleExceed"
          :on-change="handleChange"
        >
          <slot name="customBtn"></slot>
          <div class="up-load-file" v-if="!$slots.customBtn">
            <iconpark-icon
              name="shangchuanwenjian"
              v-if="name === 'file'"
              size="20"
              class="up-load-file-icon"
            ></iconpark-icon>
            <iconpark-icon
              name="shangchuantupian"
              v-else
              size="20"
              class="up-load-file-icon"
            ></iconpark-icon>
          </div>
        </el-upload>
        <div class="tip-content">
          <slot name="tip" />
        </div>
      </div>
      <div class="up-list" v-if="showUploadList">
        <ul v-if="fileList.length > 0">
          <template v-for="(item, index) in fileList" :key="item.uid || item.filePath || item.fileName || item.name || index">
            <li v-if="name !== 'pic'" class="file-list">
              <div class="name-icon">
                <iconpark-icon
                  :name="fileIconList[fileType] || fileIconList[item.fileSuffix] || fileIconList[item.suffix] || 'txt'"
                  size="18"
                  class="file-icon"
                ></iconpark-icon>
                <template v-if="item.processSelf !== '100'">
                  <div class="loading-mark" v-if="item.processSelf">{{ item.processSelf ? Math.floor(item.processSelf) : 0 }}</div>
                </template>
                <div
                  @mouseover="showDelteBtn(index)"
                  @mouseleave="hideDelteBtn()"
                  @click="downLoadFile(item)"
                  class="up-load-file-title"
                >
                  {{ item.fileName || item.name }}
                  <svg
                    v-show="showDelteBtnIndex === index"
                    class="upload-shanchu"
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    aria-label="删除附件"
                    role="img"
                    @click.stop.prevent="deleteItem(index)"
                  >
                    <path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />
                  </svg>
                </div>
              </div>
            </li>
            <li v-else class="img-list"
                @mouseover="showDelteBtn(index)"
                @mouseleave="hideDelteBtn()">
              <template v-if="item.filePath">
                <el-image style="width: 50px; font-size: 12px" :src="item.filePath"></el-image>
                <svg
                  v-show="showDelteBtnIndex === index"
                  class="img-icon-delete"
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  aria-label="删除图片"
                  role="img"
                  @click.stop.prevent="deleteItem(index)"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </template>
            </li>
          </template>
        </ul>
      </div>
    </div>
  </template>
  
  <script setup>
  import {
      ref,
      reactive,
      toRefs,
      onBeforeMount,
      onMounted,
      watch,
      watchEffect,
      computed,
      nextTick,
  } from 'vue';
  import { ElMessage, genFileId } from 'element-plus';
  import { fileIconList } from '@/assets/js/static.js';
  import { useOssUpload } from '../ossClient/index'
  
  const props = defineProps({
      multiple: { type: Boolean, default: false },
      dataObj: { type: Object, default: () => {} },
      projectId: { type: [String, Number], default: null },
      name: { type: String, default: 'file' },
      listType: { type: String, default: 'text' },
      fileTypes: String,
      defaultFiles: { type: Array, default: () => [] },
      maxCount: { type: Number, default: 1 },
      fileSize: Number,
      fileTypeMessage: String,
      fileSizeMessage: String,
      isNeedCheckFileNames: { type: Boolean, default: false },
      showUploadList: { type: Boolean, default: true },
      disabled: { type: Boolean, default: false },
      isImmediatelyUpload: { type: Boolean, default: true },
  });
  const emit = defineEmits(['upFileList', 'update:defaultFiles']);
  
  const uploadRef = ref(null);
  const fileList = ref([]);
  const uploadedFiles = new Set();
  const loading = ref(false);
  const fileName = ref('');
  const fileType = ref('');
  const showDelteBtnIndex = ref(null);
  let processSelf = ref(0);
  
  // ★ 缓存 beforeUpload 里的原生 File（不会被 Vue 响应式代理）
  let rawFileCache = null;
  
  // 监听整个文件列表：编辑时可能以相同数量的新文件替换旧文件，
  // 仅监听 length 会漏掉这种更新，导致列表显示和父级表单数据不一致。
  watch(
      () => props.defaultFiles,
      (files) => {
          fileList.value = Array.isArray(files) ? files : [];
      },
      { deep: true, immediate: true },
  );
  
  const accept = computed(() => {
      let arr = props.fileTypes.split(',');
      let str = '';
      arr.forEach((item) => {
          str += `.${item},`;
      });
      str = str.slice(0, -1);
      return str;
  });
  
  const beforeUpload = (rawFile) => {
      const isFileUploaded = uploadedFiles.has(rawFile.name);
      let flag = true;
      fileName.value = rawFile.name;
      const type = rawFile.name.substring(rawFile.name.lastIndexOf('.') + 1).toLowerCase();
      const fileTypeResult = props.fileTypes.split(',');
      const isFileType = fileTypeResult.includes(type);
  
      if (isFileUploaded && props.isNeedCheckFileNames) {
          ElMessage.error('文件已上传');
          return false;
      }
      if (!isFileType) {
          ElMessage.error(props.fileTypeMessage);
          return false;
      }
      fileType.value = type;
      if (props.fileSize) {
          const isFileSize = (rawFile.size / 1024 / 1024).toFixed(2) < props.fileSize;
          if (!isFileSize) {
              ElMessage.error(props.fileSizeMessage);
              return false;
          }
      }
      uploadedFiles.add(rawFile.name);
      rawFileCache = rawFile;       // ★ 缓存原生 File
      return flag;
  };
  
  const customRequest = async (options) => {
      // ★ 优先用 beforeUpload 缓存的原始 File，避开 Vue Proxy
      const uploadFileObj = options.file;
    const rawFile =
        (uploadFileObj?.raw instanceof File ? uploadFileObj.raw : null) ||
        (rawFileCache instanceof File ? rawFileCache : null) ||
        uploadFileObj;
    console.log('[Upload] 最终 rawFile:', rawFile, 'isFile:', rawFile instanceof File);
      if (props.isImmediatelyUpload) {
          let obsUpload = useOssUpload();
          processSelf.value = obsUpload.processSize;
          fileList.value.forEach((item) => {
              if (item.uid === rawFile.uid) {
                  item.processSelf = processSelf.value;
              }
          });
          let uploadResult = await obsUpload.uploadFile(rawFile, '', { projectId: props.projectId || props.dataObj?.projectId || props.dataObj?.aiProjectId });
          emit('upFileList', {
              filePath: uploadResult.obsPath,
              fileName: fileName.value,
              suffix: fileType.value,
              raw: rawFile,
          });
      } else {
          emit('upFileList', rawFile);
      }
  };
  
  const handleExceed = (files) => {
      uploadRef.value?.clearFiles();
      const file = files[0];
      file.uid = genFileId();
      uploadRef.value?.handleStart(file);
  };
  
  const handleChange = (file) => {
      if (file.status === 'success') {
          ElMessage.success(`${file.name} file uploaded successfully`);
      } else if (file.status === 'fail') {
          ElMessage.error(`${file.name} file upload failed.`);
      }
  };
  
  const showDelteBtn = (val) => {
      showDelteBtnIndex.value = val;
  };
  const hideDelteBtn = () => {
      showDelteBtnIndex.value = null;
  };
  const deleteItem = (index) => {
      if (index == null) {
          fileList.value = [];
      } else {
          fileList.value.splice(index, 1);
      }
      rawFileCache = null;       // ★ 删除时清缓存
      emit('update:defaultFiles', fileList.value);
  };
  
  const updateFileData = (data) => {
      fileList.value = [];
      data && data.length && data.map(ele => {
          fileList.value.push({ name: ele.fileName })
          fileName.value = ele.fileName;
          fileType.value = ele.fileSuffix.split('.')[1];
      })
  };
  
  const downLoadFile = (item) => {
      if (item.filePath && item.filePath.includes('https')) {
          const oldDomains = [
              'https://whln-public.obs.cn-north-4.myhuaweicloud.com',
              'https://whln.obs.cn-north-4.myhuaweicloud.com:443'
          ];
          const newDomain = 'https://rustfs.wh-ge.com/whln-prod-public';
  
          let newFilePath = item.filePath;
          oldDomains.forEach(oldDomain => {
              if (newFilePath.startsWith(oldDomain)) {
                  newFilePath = newFilePath.replace(oldDomain, newDomain);
              }
          });
  
          window.open(newFilePath);
      }
  }
  
  defineExpose({
      deleteItem,
      updateFileData,
  });
  </script>
  
  <style scoped lang="scss">
      .upload-content {
          margin-top: 20px;
          :deep(.el-upload.is-disabled) {
              .up-load-file {
                  cursor: not-allowed !important;
              }
          }
      }
      .upload-item {
          display: flex;
          align-items: center;
          .avatar-uploader {
              // 隐藏原生文件选择控件的按钮及“未选择任何文件”文案，
              // 文件选择仍由虚线上传区域触发。
              :deep(.el-upload__input) {
                  display: none !important;
              }
              :deep(.el-upload__text) {
                  display: none !important;
              }
              .up-load-file {
                  width: 52px;
                  height: 52px;
                  background: #f5f6f9;
                  border-radius: 4px;
                  border: 1px dashed #d2d5e1;
                  margin-right: 16px;
                  display: flex;
                  justify-content: center;
                  align-items: center;
                  cursor: pointer;
                  transition: border-color linear 0.2s;
                  &:hover {
                      border-color: #036b64;
                  }
              }
          }
      }
      .up-list {
          ul {
              .file-list {
                  height: 18px;
                  font-size: 12px;
                  color: #363b4d;
                  line-height: 12px;
                  margin: 10px 0 0 0;
                  position: relative;
                  cursor: pointer;
                  .name-icon{
                      display: flex;
                      align-items: center;
                      margin-bottom: 5px;
                  }
                  .upload-shanchu {
                      display: inline-block;
                      flex: 0 0 auto;
                      margin-left: 10px;
                      color: #f56c6c;
                      cursor: pointer;
                      fill: none;
                      opacity: 0;
                      transition: opacity 0.15s ease;
                      stroke: currentColor;
                      stroke-width: 1.8;
                      stroke-linecap: round;
                      stroke-linejoin: round;
                  }
                  .up-load-file-title:hover .upload-shanchu {
                      opacity: 1;
                  }
                  .upload-shanchu:hover {
                      color: #d9363e;
                  }
                  .up-load-file-title {
                      display: flex;
                      line-height: 18px;
                  }
                  .file-icon {
                      margin-right: 8px;
                  }
                  .loading-mark {
                      width: 18px;
                      height:18px;
                      background-color: rgba(#000,0.2);
                      position: absolute;
                      text-align: center;
                      line-height: 18px;
                      color: #fff;
                      font-size: 10px;
                  }
              }
              .img-list  {
                  width: 50px;
                  margin-top: 10px;
                  position: relative;
                  cursor: pointer;
                  .img-icon-delete {
                      position: absolute;
                      top: -8px;
                      right: -12px;
                      box-sizing: content-box;
                      padding: 3px;
                      border-radius: 50%;
                      background: #fff;
                      color: #f56c6c;
                      fill: none;
                      stroke: currentColor;
                      stroke-width: 2;
                      stroke-linecap: round;
                      cursor: pointer;
                      z-index: 2;
                      opacity: 0;
                      transition: opacity 0.15s ease;
                  }
                  &:hover .img-icon-delete {
                      opacity: 1;
                  }
              }
          }
      }
  </style>