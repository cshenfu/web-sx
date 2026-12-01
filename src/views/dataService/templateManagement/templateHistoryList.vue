<template>
        <div class="user-list-content">
          <List :activeKey="2"></List>
      </div>
</template>

<script setup>
import { ref, reactive, toRefs, onBeforeMount, onMounted, watchEffect, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import List from './components/allList.vue';
/**
* 路由对象
*/
const route = useRoute();
/**
* 路由实例
*/
const router = useRouter();

const data = reactive({})
onBeforeMount(() => {
})
onMounted(() => {
})
watchEffect(()=>{
})

</script>
<style scoped lang='scss'>
  .user-list-content{
    padding: 24px;
    background: #ffffff;
    min-height: calc(100vh - 120px);
  }
</style>