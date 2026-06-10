Component({
  properties: {
    // 违规标签列表，格式：[{ type: 'safety'|'hygiene'|'price', label: '消防违规' }]
    tags: {
      type: Array,
      value: [],
      observer: '_onTagsChange'
    }
  },

  data: {
    displayTags: [],   // 最多 3 个标签
    overflowCount: 0   // 超出数量
  },

  methods: {
    _onTagsChange(tags) {
      if (!tags || tags.length === 0) {
        this.setData({ displayTags: [], overflowCount: 0 })
        return
      }

      const MAX_DISPLAY = 3
      const displayTags = tags.slice(0, MAX_DISPLAY).map(tag => ({
        ...tag,
        color: this._getTagColor(tag.type || tag.category)
      }))

      const overflowCount = Math.max(0, tags.length - MAX_DISPLAY)

      this.setData({ displayTags, overflowCount })
    },

    _getTagColor(category) {
      const colorMap = {
        safety: 'safety',
        hygiene: 'hygiene',
        price: 'price'
      }
      return colorMap[category] || 'safety'
    }
  }
})
