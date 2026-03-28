<script>
	export default {
		onLaunch: function() {
			console.log('App Launch')
			this.hideTabBarForApp()
			try {
				if (typeof uni !== 'undefined' && uni && typeof uni.getSystemInfoSync === 'function') {
					const info = uni.getSystemInfoSync()
					console.log('device info', info)
					console.log('device brand', info.brand, 'model', info.model, 'system', info.system)
				}
				const syncPushClientId = (cid) => {
					try {
						if (!cid) return
						if (typeof uni !== 'undefined' && uni) {
							try {
								uni.setStorageSync('push_client_id', cid)
							} catch (e2) {}
							let username = ''
							try {
								const raw = uni.getStorageSync('current_user')
								const u = raw != null ? raw : {}
								username = typeof u.username === 'string' ? u.username : ''
							} catch (e3) {}
							if (username && typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.callFunction === 'function') {
								uniCloud.callFunction({
									name: 'users',
									data: {
										action: 'updatePushClientId',
										data: {
											username,
											pushClientId: cid,
											platform: 'android'
										}
									}
								})
							}
						}
					} catch (e4) {}
				}
				if (typeof uni !== 'undefined' && uni && typeof uni.getPushClientId === 'function') {
					uni.getPushClientId({
						success(res) {
							const cid = res && res.cid ? String(res.cid) : ''
							console.log('uniPush clientId', cid)
							syncPushClientId(cid)
						},
						fail(err) {
							console.log('uniPush getPushClientId fail', err)
						}
					})
				} else if (typeof plus !== 'undefined' && plus && plus.push && typeof plus.push.getClientInfo === 'function') {
					const info = plus.push.getClientInfo()
					const cid = info && info.clientid ? String(info.clientid) : ''
					console.log('uniPush clientId', cid)
					syncPushClientId(cid)
				}
			} catch (e) {}
			try {
				if (typeof uni !== 'undefined' && uni && typeof uni.addInterceptor === 'function') {
					const allowList = [
						'/pages/index/index',
						'/pages/account/index',
						'/pages/account/login'
					]
					const isAllowed = (url) => {
						if (!url || typeof url !== 'string') return false
						const clean = url.split('?')[0]
						return allowList.includes(clean)
					}
					const checkLogin = () => {
						const raw = uni.getStorageSync('current_user')
						const cur = raw != null ? raw : {}
						const username = typeof cur.username === 'string' ? cur.username : ''
						return username.length > 0
					}
					const guard = {
						invoke(args) {
							try {
								const targetUrl = args && args.url ? args.url : ''
								if (checkLogin() || isAllowed(targetUrl)) {
									return args
								}
								uni.showToast({ title: '请先登录', icon: 'none' })
								setTimeout(() => {
									if (typeof uni !== 'undefined' && uni && typeof uni.reLaunch === 'function') {
										uni.reLaunch({ url: '/pages/index/index' })
									}
								}, 600)
								return false
							} catch (e) {
								return args
							}
						}
					}
					uni.addInterceptor('navigateTo', guard)
					uni.addInterceptor('redirectTo', guard)
					uni.addInterceptor('reLaunch', guard)
					uni.addInterceptor('switchTab', guard)
					try {
						if (typeof uni.onPushMessage === 'function') {
							uni.onPushMessage((res) => {
								try {
									if (!res) return
									const rawData = res.data || res.payload || {}
									let payload = rawData && rawData.payload != null ? rawData.payload : rawData
									if (typeof payload === 'string') {
										try {
											payload = JSON.parse(payload)
										} catch (e2) {}
									}
									const eventType = res && res.type != null ? String(res.type) : ''
									if (eventType === 'receive') {
										const t0 = payload && payload.type != null ? String(payload.type).trim() : ''
										const t = t0.toLowerCase()
										const canAffectInbox = ['borrow', 'outbound', 'inbound', 'work-order', 'export_download', 'url'].includes(t)
										if (canAffectInbox && typeof uni !== 'undefined' && uni && typeof uni.$emit === 'function') {
											uni.$emit('messages-unread-refresh', { delta: 1 })
										}
										return
									}
									if (eventType !== 'click') return
									const t = payload && payload.type ? String(payload.type) : ''
									const id = payload && payload.orderId ? String(payload.orderId) : ''
									const link = payload && payload.url ? String(payload.url) : ''
									let url = ''
									if (t === 'borrow') {
										if (!id) return
										url = '/pages/warehouse/outbound/borrow-order-detail?id=' + encodeURIComponent(id)
									} else if (t === 'outbound') {
										if (!id) return
										url = '/pages/warehouse/outbound/detail?id=' + encodeURIComponent(id)
									} else if (t === 'inbound') {
										if (!id) return
										url = '/pages/warehouse/inbound/detail?id=' + encodeURIComponent(id)
									} else if (t === 'url' && link) {
										if (typeof plus !== 'undefined' && plus && plus.runtime && typeof plus.runtime.openURL === 'function') {
											plus.runtime.openURL(link)
											return
										} else {
											url = link
										}
									}
									if (url && typeof uni.navigateTo === 'function') {
										uni.navigateTo({ url })
									}
								} catch (e3) {}
							})
						}
					} catch (e5) {}
				}
			} catch (e) {}
			try {
				if (typeof plus !== 'undefined' && plus && plus.runtime) {
					const handleDeepLink = (arg) => {
						try {
							const raw = arg != null ? String(arg) : ''
							if (!raw) return
							let query = ''
							const qm = raw.indexOf('?')
							if (qm >= 0) {
								query = raw.slice(qm + 1)
							} else if (raw.indexOf('type=') >= 0 || raw.indexOf('id=') >= 0) {
								query = raw
							}
							if (!query) return
							const params = {}
							query.split('&').forEach((pair) => {
								if (!pair) return
								const sp = pair.split('=')
								const k = decodeURIComponent(sp[0] || '')
								const v = decodeURIComponent(sp[1] || '')
								if (k) params[k] = v
							})
							const type = params.type || ''
							const id = params.id || ''
							if (!type || !id) return
							let url = ''
							if (type === 'work') {
								url = '/pages/project/detail?id=' + encodeURIComponent(id)
							} else if (type === 'outbound') {
								url = '/pages/warehouse/outbound/detail?id=' + encodeURIComponent(id)
							} else if (type === 'borrow') {
								url = '/pages/warehouse/outbound/borrow-order-detail?id=' + encodeURIComponent(id)
							}
							if (url && typeof uni !== 'undefined' && uni && typeof uni.navigateTo === 'function') {
								uni.navigateTo({ url })
							}
						} catch (e2) {}
					}
					const args = plus.runtime.arguments || ''
					if (args) {
						handleDeepLink(args)
					}
					if (typeof plus.runtime.onOpenURL === 'function') {
						plus.runtime.onOpenURL((u) => {
							handleDeepLink(u)
						})
					}
				}
			} catch (e6) {}
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	page,
	view,
	text,
	label,
	button {
		-webkit-user-select: text;
		user-select: text;
	}
</style>
