<template>
    <div class="user-list-content">
      <!-- <div class="user-tabs">
          <ul class="user-tabs-ul">
              <li class="user-tabs-li" @click="chooseTabs(1)" :class="activeKey==1?'active':''">已发布</li>
              <li class="user-tabs-li" @click="chooseTabs(2)" :class="activeKey==2?'active':''">历史版本</li>
              <li class="user-tabs-li" @click="chooseTabs(3)" :class="activeKey==3?'active':''">历史版本</li>
              <li class="user-tabs-li" @click="chooseTabs(4)" :class="activeKey==4?'active':''">已下架</li>
              <li class="user-tabs-li" @click="chooseTabs(5)" :class="activeKey==5?'active':''">已上架</li>
            </ul>
      </div> -->
      <div class="user-content">
          <List :activeKey="activeKey"></List>
      </div>
    </div>
  </template>
  
  <script setup>
  import List from './components/allList.vue';
  import { ref, reactive, onMounted, computed, watch, nextTick}  from 'vue';
  import {useRouter, useRoute} from 'vue-router';
  
  const activeKey  = ref(1);
  const arr = ref([1,2,3,4,5,6,7,8,9,10])
  const chooseTabs = (index) => {
      activeKey.value = index;
  }
  const router = useRouter()
  const route = useRoute()
  onMounted(() => {
    // route.query.type !== null && chooseTabs(route.query.type * 1 + 1)
  })
  const goPath = () => {
    router.push({path: '/user/add'})
  }
  </script>
  <style scoped lang='scss'>
  @import '@/assets/css/tabs.scss';
  .user-list-content{
    padding: 24px;
    background: #ffffff;
    min-height: calc(100vh - 120px);
  }
  </style>
  