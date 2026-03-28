<template>
  <view class="page"></view>
</template>

<script>
export default {
  onLoad(options) {
    const id = options && options.id ? String(options.id) : ''
    const url = '/pages/project/relocation/archive-review?mode=drawing&id=' + encodeURIComponent(id)
    if (typeof uni !== 'undefined' && uni && typeof uni.redirectTo === 'function') {
      uni.redirectTo({ url })
    }
  }
}
</script>

<style>
.page {
  min-height: 100vh;
}
</style>
