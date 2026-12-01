<template>
    <SearchBar :searchKey="searchKey" @handleSearch="handleSearch" @resetSearch="resetSearch" class="my-project-list-search">
        <a-flex :vertical="false" wrap="wrap">
            <!-- <a-select
                v-model:value="searchKey.type"
                style="width: 140px; margin-right: 10px"
                placeholder="模板分类"
            >
                <a-select-option :value="item.value" v-for="item in TEMPLATE_TUPES">{{ item.label }}</a-select-option>
            </a-select> -->
            <a-input
                v-model:value="searchKey.name"
                placeholder="模板名称"
                class="site-input-right"
                style="width: 220px; text-align: center"
            >
                <template #suffix>
                    <iconpark-icon name="sousuo" size="12"></iconpark-icon>
                </template>
            </a-input>
        </a-flex>
    </SearchBar>
</template>
<script setup>
    import SearchBar from '../../../../components/searchBar/SearchBar';
    import { reactive } from 'vue';
    import {TEMPLATE_TUPES} from './allList'
    const emit = defineEmits(['handleSearch', 'resetSearch']);
    const searchKey = reactive({
        // type: 1,
        name: '',
    });
    const dateFormat = 'YYYY-MM-DD HH:mm:ss';
    // 搜索
    const handleSearch = () => {
        console.log(searchKey, 'searchKey');
        emit('handleSearch', searchKey);
    };
    // 重置
    const resetSearch = () => {
        for (const key in searchKey) {
            if (Object.hasOwnProperty.call(searchKey, key)) {
                searchKey[key] = null;
            }
        }
        emit('resetSearch', searchKey);
    };
    defineExpose({
        searchKey,
    });
</script>
<style lang="scss" scoped>
.my-project-list-search{
    margin-top: 12px
}
    .search-item {
        display: flex;
        justify-content: space-around;
        align-items: center;
        margin-right: 12px;
        &:last-child {
            margin-right: 0;
        }
        .search-label-self {
            flex: 0 0 auto;
            margin-right: 12px;
            font-size: 12px;
            color: #363b4d;
        }
    }
</style>
