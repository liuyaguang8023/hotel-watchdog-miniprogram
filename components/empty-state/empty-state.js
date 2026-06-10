Component({
  properties: {
    // 主标题
    title: {
      type: String,
      value: '未查询到相关舆情信息'
    },
    // 副标题说明
    description: {
      type: String,
      value: '此结果仅反映公开舆情数据，不代表酒店无风险'
    },
    // 操作按钮文字（为空则不展示按钮）
    actionText: {
      type: String,
      value: ''
    }
  },

  methods: {
    onAction() {
      this.triggerEvent('action')
    }
  }
})
