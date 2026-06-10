Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    }
  },

  methods: {
    onClose() {
      this.triggerEvent('close')
    },

    preventScroll() {
      // 阻止遮罩层下的滚动穿透
      return
    }
  }
})
