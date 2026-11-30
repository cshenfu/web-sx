<template>
    <div class="template-home-components">
        <h1>
            <iconpark-icon name="fengdian" size="24"></iconpark-icon>
            <i>风电-陆上</i>
        </h1>
        <div class="flex-box">
            <div>
                <header>一键风电可研</header>
                <a-row>
                    <a-col :span="8" @click="goJump(1, 1)">
                        <h2>{{ fanTemplateData.waitting }}</h2>
                        <h4>待发布</h4>
                    </a-col>
                    <a-col :span="8" @click="goJump(1, 2)">
                        <h2>{{ fanTemplateData.publish }}</h2>
                        <h4>已发布</h4>
                    </a-col>
                    <a-col :span="8" @click="goJump(1, 3)">
                        <h2>{{ fanTemplateData.history }}</h2>
                        <h4>历史版本</h4>
                    </a-col>
                </a-row>
            </div>
            <!-- <div>
                <header>AI找风资源</header>
                <a-row>
                    <a-col :span="8">
                        <h2>{{ automaticData.waitting }}</h2>
                        <h4>待发布</h4>
                    </a-col>
                    <a-col :span="8">
                        <h2>{{ automaticData.publish }}</h2>
                        <h4>已发布</h4>
                    </a-col>
                    <a-col :span="8">
                        <h2>{{ automaticData.history }}</h2>
                        <h4>历史版本</h4>
                    </a-col>
                </a-row>
            </div> -->
        </div>
        <!-- <h1>
            <iconpark-icon name="guangfu" size="24"></iconpark-icon>
            <i>光伏-陆上</i>
        </h1>
        <div class="flex-box">
            <div>
                <header>一键风电可研</header>
                <a-row>
                    <a-col :span="8">
                        <h2>{{ sunTemplateData.waitting }}</h2>
                        <h4>待发布</h4>
                    </a-col>
                    <a-col :span="8">
                        <h2>{{ sunTemplateData.publish }}</h2>
                        <h4>已发布</h4>
                    </a-col>
                    <a-col :span="8">
                        <h2>{{ sunTemplateData.history }}</h2>
                        <h4>历史版本</h4>
                    </a-col>
                </a-row>
            </div>
        </div> -->
    </div>
</template>
<style scoped lang="scss">
    .template-home-components {
        padding: 24px;
        background: #ffffff;
        min-height: calc(100vh - 120px);
        h1 {
            display: flex;
            align-items: center;
            font-size: 14px;
            margin-bottom: 16px;
            iconpark-icon {
                margin-right: 12px;
            }
            > i {
                font-size: 14px;
                font-weight: 500;
            }
        }
        .flex-box { 
            display: flex;
            margin-bottom: 16px;
            >div{
                flex: none;
                width: 49%;
                background: #F2F7F7;
                padding: 20px 24px;
                &:first-child{
                    margin-right: 2%;
                }
                &:hover{
                    background: linear-gradient(135deg, #E7F4F2 0%, #F2F7F7 100%);
                    box-shadow: 0 4px 14px rgba(3, 107, 100, 0.10);
                    transition: background 0.2s ease, box-shadow 0.2s ease;
                }
                header{
                    font-size: 16px;
                    font-weight: 500;
                    margin-bottom: 24px;
                }
                .ant-col{
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: flex-end;
                    cursor: pointer;
                    &:nth-child(2) {
                        border-left: 1px solid #EAEAEA;
                        border-right: 1px solid #EAEAEA;
                    }
                    h2{
                        line-height: 32px;
                        font-size: 32px;
                        color: #3D435D;
                        &:hover{
                            color: #036B64;
                            font-size: 40px;
                        }
                    }
                    h4{
                        font-size: 12px;
                        margin-top: 10px;
                    }
                }
            }
        }  
        
    }
</style>
<script setup>
    import { ref } from 'vue';
    import { useRouter } from 'vue-router';
    const router = useRouter();

    const fanTemplateData = ref({
        waitting: 3,
        publish: 2,
        history: 2,
    });
    const sunTemplateData = ref({
        waitting: 3,
        publish: 2,
        history: 2,
    });
    const automaticData = ref({
        waitting: 3,
        publish: 2,
        history: 2,
    });

    const goJump = (type, item) => {
        router.push({
            path: '/template/list',
            query: {
                type: type,
                classify: item
            },
        });
    };
</script>
