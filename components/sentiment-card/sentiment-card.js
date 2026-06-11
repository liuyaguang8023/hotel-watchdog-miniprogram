Component({
  properties: {
    sentiment: {
      type: Object,
      value: {
        id: '',
        hotelName: '',
        category: 'safety',
        categoryLabel: '安全',
        summary: '',
        source: '',
        sourceIcon: '📎',
        publishTime: '',
        city: '',
        influence: 0
      }
    },
    compact: {
      type: Boolean,
      value: false
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { id: this.properties.sentiment.id })
    }
  }
})
