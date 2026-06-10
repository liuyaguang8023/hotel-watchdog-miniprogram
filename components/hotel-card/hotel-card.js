Component({
  properties: {
    hotel: {
      type: Object,
      value: {}
    },
    // 是否有违规记录（决定左侧红色强调线）
    highlight: {
      type: Boolean,
      value: false
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { hotel: this.data.hotel })
    }
  }
})
