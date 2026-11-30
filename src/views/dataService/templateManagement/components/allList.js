const TEMPLATE_TABLE_LIST_CLOUMN= [
    {
        title: '模板名称',
        scopedSlots: 'name',
    },
    
    {
        title: '版本',
        dataIndex: 'version',
    },
    
    {
        title: '总参数',
        dataIndex: 'paramTotal',
    },
    {
        title: '去重参数',
        dataIndex: 'paramNum',
    },
    {
        title: '上传时间', 
        dataIndex: 'updateTimeCheck',
    },
    {
        title: '操作',
        scopedSlots: 'operation',
        width:136,
        fixed: 'right',
    },
]
const TEMPLATE_TUPES= [
    {
        value: 1,
        label: '一键式可研',
    }
]
export{
    TEMPLATE_TABLE_LIST_CLOUMN,
    TEMPLATE_TUPES
}