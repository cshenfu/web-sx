<template>
    <SearchBar :searchKey="searchKey" @handleSearch="handleSearch" @resetSearch="resetSearch">
        <a-flex :vertical="false" wrap="wrap" class="my-project-list-search">
            <template v-if="props.showMoreSearch">
                <SelectSearch
                    :selectValue="searchKey.year"
                    width="120px"
                    placeholder="年份"
                    :options="yearOptions"
                    @changeAreaData="changeYear"
                ></SelectSearch>
                <SelectSearch
                    :selectValue="searchKey.quarter"
                    width="120px"
                    placeholder="季度"
                    :options="quarterOptions"
                    @changeAreaData="changeQuarter"
                ></SelectSearch>
                <div class="province-select">
                    <a-select
                        v-model:value="searchKey.provinceCode"
                        style="width: 120px;"
                        placeholder="省份"
                        :fieldNames="{
                            label: 'regionName',
                            value: 'regionCode',
                        }"
                        @change="changeProvince"
                        :options="provinceOptions"
                    >
                    </a-select>
                </div>
            </template>
            <a-input
                allowClear
                v-model:value="searchKey.name"
                placeholder="名称"
                class="site-input-right search-item-box"
                style="width: 220px; text-align: center"
            >
                <template #suffix>
                    <iconpark-icon name="sousuo" size="12"></iconpark-icon>
                </template>
            </a-input>
            <a-input
                allowClear
                v-model:value="searchKey.code"
                placeholder="编号"
                class="site-input-right search-item-box"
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
    import SearchBar from '@/components/searchBar/SearchBar.vue';
    import SelectSearch from '@/components/selectSearch/SelectSearch.vue';
    import { getProvince } from '@/api/modules/public';
    import { ref, reactive, onBeforeMount, computed } from 'vue';
    import { getMaterialPrice } from '@/api/modules/sourceData/estimateProject';
    import { useRoute } from 'vue-router';
    const route = useRoute();
    const props = defineProps({
        componentType: {
            type: String,
            default: 'wind',
        },
        showMoreSearch: {
            type: Boolean,
            default: false,
        },
        // 全国材料价格库使用创建概算相同的动态年份-季度数据
        dynamicPriceLibrary: {
            type: Boolean,
            default: false,
        },
    });
    const provinceOptions = ref([]);
    const staticYearOptions = [
        { label: '2025年', value: 2025 },
        { label: '2024年', value: 2024 },
        { label: '2023年', value: 2023 },
        { label: '2022年', value: 2022 },
        { label: '2021年', value: 2021 },
        { label: '2020年', value: 2020 },
        { label: '2019年', value: 2019 },
    ];
    const staticQuarterOptions = [
        { label: '第一季度', value: 1 },
        { label: '第二季度', value: 2 },
        { label: '第三季度', value: 3 },
        { label: '第四季度', value: 4 },
    ];
    const priceLibraryData = ref([]);
    const yearOptions = computed(() => {
        if (!props.dynamicPriceLibrary) return staticYearOptions;
        return priceLibraryData.value
            .map(item => ({ label: `${item.year}年`, value: Number(item.year) }))
            .sort((a, b) => b.value - a.value);
    });
    const quarterOptions = computed(() => {
        if (!props.dynamicPriceLibrary) return staticQuarterOptions;
        const currentYear = priceLibraryData.value.find(item => Number(item.year) === Number(searchKey.year));
        return (currentYear?.quarters || [])
            .map(Number)
            .sort((a, b) => a - b)
            .map(value => ({
                label: `第${['一', '二', '三', '四'][value - 1] || value}季度`,
                value,
            }));
    });
    const emit = defineEmits(['handleSearch', 'resetSearch']);
    const selectCompanyNameRef = ref(null);
    const searchKey = reactive({
        name: '',
        code: '',
        year: null,
        quarter: null,
        provinceName: null,
        provinceCode: null,
    });
    const getLatestPricePeriod = () => {
        const periods = priceLibraryData.value.flatMap(item =>
            (item.quarters || []).map(quarter => ({
                year: Number(item.year),
                quarter: Number(quarter),
            })),
        );
        return periods.sort((a, b) => b.year - a.year || b.quarter - a.quarter)[0] || null;
    };
    const loadPriceLibraryOptions = async () => {
        try {
            const res = await getMaterialPrice(3);
            if ((res.code === 200 || res.code === 0) && Array.isArray(res.data)) {
                priceLibraryData.value = res.data.filter(item => item && item.year != null);
                const latest = getLatestPricePeriod();
                if (latest) {
                    searchKey.year = latest.year;
                    searchKey.quarter = latest.quarter;
                    // 年份季度接口加载后，立即按最新周期查询全国材料价格库
                    emit('handleSearch', { ...searchKey });
                }
            }
        } catch (error) {
            console.error('获取全国材料价格库年份季度失败', error);
        }
    };
    const changeYear = (value) => {
        searchKey.year = value ?? null;
        if (props.dynamicPriceLibrary) {
            const options = quarterOptions.value;
            if (!options.some(item => item.value === Number(searchKey.quarter))) {
                searchKey.quarter = options.length ? options[options.length - 1].value : null;
            }
        }
    };
    const changeQuarter = (value) => {
        searchKey.quarter = value ?? null;
    };
    // 更换省份，拿到省份名称
    const changeProvince = (val) => {
        searchKey.provinceCode = val;
        const index = provinceOptions.value.findIndex((item) => item.regionCode == val);
        if (index > -1) {
            searchKey.provinceName = provinceOptions.value[index].regionName;
            console.log(searchKey);
        }
    };
    // 搜索
    const handleSearch = (val) => {
        if (val) {
            searchKey[val.key] = val.value;
        }
        emit('handleSearch', searchKey);
    };
    // 重置
    const resetSearch = () => {
        searchKey.name = '';
        searchKey.code = '';
        searchKey.provinceName = null;
        searchKey.provinceCode = null;
        if (props.dynamicPriceLibrary) {
            const latest = getLatestPricePeriod();
            searchKey.year = latest?.year ?? null;
            searchKey.quarter = latest?.quarter ?? null;
        } else {
            searchKey.year = null;
            searchKey.quarter = null;
        }
        selectCompanyNameRef.value && selectCompanyNameRef.value.clearSearch();
        emit('resetSearch', { ...searchKey });
    };
    onBeforeMount(async () => {
        const tasks = [
            getProvince().then((res) => {
                if (res.code == 200 && res.data?.subList) {
                    provinceOptions.value = res.data.subList || [];
                }
            }).catch(error => console.error('获取省份失败', error)),
        ];
        if (props.dynamicPriceLibrary) tasks.push(loadPriceLibraryOptions());
        await Promise.all(tasks);
    });
    defineExpose({
        searchKey,
    });
</script>
<style lang="scss" scoped>
    .search-item-box {
        margin-right: 12px;
        margin-bottom: 16px;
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
    /* 下拉框和输入框统一高度，避免搜索栏控件错位 */
    :deep(.select-search .ant-select-selector),
    :deep(.province-select .ant-select-selector),
    :deep(.ant-input),
    :deep(.ant-input-affix-wrapper) {
        height: 32px !important;
        min-height: 32px !important;
        box-sizing: border-box;
    }
    :deep(.select-search .ant-select-selection-item),
    :deep(.select-search .ant-select-selection-placeholder),
    :deep(.province-select .ant-select-selection-item),
    :deep(.province-select .ant-select-selection-placeholder) {
        line-height: 30px !important;
    }
    :deep(.ant-input-affix-wrapper input.ant-input) {
        height: 28px !important;
    }
</style>
