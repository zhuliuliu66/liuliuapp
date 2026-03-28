<template>
	<view class="container">
		<view class="header">
			<text class="title">物料分类管理</text>
		</view>
		
		<view class="content">
			<!-- 操作按钮区域 -->
			<view class="toolbar">
				<button class="btn btn-edit" @click="toggleEdit">{{ isEditing ? '完成编辑' : '编辑' }}</button>
				<button class="btn btn-delete" @click="deleteSelected" :disabled="isDeleteDisabled">删除</button>
				<button class="btn btn-template" @click="downloadTemplate">下载模板</button>
				<button class="btn btn-import" @click="importData">导入</button>
				<button class="btn btn-save" @click="saveData">保存</button>
			</view>
			
			<!-- 表格区域 -->
			<scroll-view class="table-container" scroll-x="true" scroll-y="false">
				<view class="table">
					<!-- 表头 -->
						<view class="table-header" :class="{ editing: isEditing }">
						<view class="table-cell checkbox-cell" v-if="isEditing">
							<checkbox @change="selectAll" :checked="allSelected"></checkbox>
						</view>
						<view class="table-cell col-code">物料编码</view>
						<view class="table-cell col-name">物料名称</view>
						<view class="table-cell col-spec">规格型号</view>
						<view class="table-cell col-unit">单位</view>
					</view>
					
					<!-- 表格数据行 -->
					<view class="table-row" :class="{ editing: isEditing, 'row-selected': selectedRows.includes(index) }" v-for="(item, index) in tableData" :key="index">
						<view class="table-cell checkbox-cell" v-if="isEditing">
							<checkbox @click="selectRow(index)" :checked="selectedRows.includes(index)"></checkbox>
						</view>
						<view class="table-cell col-code">
							<input v-if="isEditing" v-model="item.code" class="cell-input" />
							<text v-else>{{ item.code }}</text>
						</view>
						<view class="table-cell col-name">
							<input v-if="isEditing" v-model="item.name" class="cell-input" />
							<text v-else>{{ item.name }}</text>
						</view>
						<view class="table-cell col-spec">
							<input v-if="isEditing" v-model="item.spec" class="cell-input" />
							<text v-else>{{ item.spec }}</text>
						</view>
						<view class="table-cell col-unit">
							<input v-if="isEditing" v-model="item.unit" class="cell-input" />
							<text v-else>{{ item.unit }}</text>
						</view>
					</view>
					
					<!-- 新增一行按钮 -->
					<view class="table-row add-row" v-if="isEditing" @click="addNewRow">
						<view class="table-cell add-cell">
							<text class="add-text">+ 新增一行</text>
						</view>
					</view>
				</view>
			</scroll-view>
        </view>
    </view>
    <bottom-nav />
</template>

<script>
import BottomNav from '../../../components/bottom-nav.vue'
export default {
  components: { BottomNav },
  data() {
    return {
      isEditing: false,
      selectedRows: [],
      allSelected: false,
      tableData: [],
      currentRole: '',
      currentRoles: [],
      canEdit: false
    }
  },
  computed: {
    isDeleteDisabled() {
      const rows = Array.isArray(this.selectedRows) ? this.selectedRows : []
      const disabled = !this.isEditing || rows.length === 0
      console.log('Delete button disabled:', disabled, 'isEditing:', this.isEditing, 'selectedRows.length:', rows.length)
      return disabled
    }
  },
  onLoad() {
    console.log('页面加载，开始从云端加载数据')
    this.initCurrentUserRole()
    this.loadCloudData()
  },
  methods: {
    normalizeRole(role) {
      const r = String(role || '').toLowerCase()
      if (r === 'approver' || r === 'approve') return 'approve'
      if (r === 'manager' || r === 'manger') return 'manger'
      if (r === 'developer' || r === 'develop' || r === 'admin') return 'developer'
      if (r === 'admin_2') return 'admin_2'
      if (r === 'in_house') return 'in_house'
      if (r === 'out_house') return 'out_house'
      if (r === 'worker') return 'worker'
      if (r === 'debugger') return 'debugger'
      if (r === 'judge') return 'judge'
      if (r === 'achive' || r === 'archive') return 'achive'
      return r
    },
    initCurrentUserRole() {
      try {
        let cur = {}
        if (typeof uni !== 'undefined' && uni && typeof uni.getStorageSync === 'function') {
          const raw = uni.getStorageSync('current_user')
          cur = raw != null ? raw : {}
        } else if (typeof localStorage !== 'undefined') {
          try {
            const s = localStorage.getItem('current_user')
            cur = s != null ? JSON.parse(String(s)) : {}
          } catch (_) {
            cur = {}
          }
        }
        const r0 = this.normalizeRole(cur.role || '')
        const rolesRaw = Array.isArray(cur.roles) ? cur.roles : []
        const roles = []
        rolesRaw.forEach(it => {
          if (!it) return
          const v = this.normalizeRole(it)
          if (!v || roles.includes(v)) return
          roles.push(v)
        })
        const primary = r0 || (roles.length ? roles[0] : '')
        this.currentRole = primary
        this.currentRoles = roles
        this.canEdit = primary === 'developer' || primary === 'admin_2' || roles.includes('developer') || roles.includes('admin_2')
      } catch (e) {
        this.currentRole = ''
        this.currentRoles = []
        this.canEdit = false
      }
    },
    toggleEdit() {
      if (!this.canEdit) {
        uni.showToast({
          title: '无权限编辑',
          icon: 'none'
        })
        return
      }
      this.isEditing = !this.isEditing
      if (!this.isEditing) {
        this.selectedRows = []
        this.allSelected = false
      }
    },
    selectAll(e) {
      const checked = e && e.detail && e.detail.value
      this.allSelected = !!checked
      if (this.allSelected) {
        this.selectedRows = this.tableData.map((_, index) => index)
      } else {
        this.selectedRows = []
      }
    },
			
			// 单行勾选/取消选择
			selectRow(index) {
				console.log('selectRow called with index:', index);
				console.log('selectedRows before:', this.selectedRows);
				
				const selectedIndex = this.selectedRows.indexOf(index);
				
				if (selectedIndex > -1) {
					// 已选中则取消选择
					this.selectedRows.splice(selectedIndex, 1);
					console.log('Removed index', index);
				} else {
					// 未选中则加入选择
					this.selectedRows.push(index);
					console.log('Added index', index);
				}
				
				console.log('selectedRows after:', this.selectedRows);
				this.allSelected = this.selectedRows.length === this.tableData.length;
			},
			
			// 删除选中行
			async deleteSelected() {
				if (!this.canEdit) {
					uni.showToast({
						title: '无权限删除',
						icon: 'none'
					});
					return;
				}
				console.log('deleteSelected called, selectedRows:', this.selectedRows);
				if (this.selectedRows.length === 0) {
					console.log('No rows selected, showing toast');
					uni.showToast({
						title: '请先选择要删除的行',
						icon: 'none'
					});
					return;
				}
				
				uni.showModal({
					title: '删除确认',
					content: `确认删除选中的 ${this.selectedRows.length} 条记录吗？`,
					success: (res) => {
						if (!res.confirm) return;
						uni.showLoading({ title: '正在删除...' });
						const idsToDelete = this.selectedRows
							.map(index => this.tableData[index]._id)
							.filter(id => id);
						if (idsToDelete.length > 0) {
							uniCloud.callFunction({
								name: 'material-category',
								data: {
									action: 'batchDelete',
									data: { ids: idsToDelete }
								}
							}).then((result) => {
								const respCode = result && result.result && result.result.code;
								if (respCode === 0 || respCode === 200) {
									return this.loadCloudData().then(() => {
										this.selectedRows = [];
										this.allSelected = false;
										uni.showToast({ title: '删除成功', icon: 'success' });
									});
								} else {
									console.error('批量删除分类失败', result && result.result);
									const msg = result && result.result && result.result.message;
									const msgText = msg != null ? String(msg) : '删除失败';
									uni.showToast({ title: '删除失败：' + msgText, icon: 'none' });
								}
							}).catch((error) => {
								console.error('批量删除分类异常:', error);
								const errMsg = error && error.message;
								const msgText = errMsg != null ? String(errMsg) : '删除失败';
								uni.showToast({ title: '删除失败：' + msgText, icon: 'none' });
							}).finally(() => {
								uni.hideLoading();
							});
						} else {
							this.selectedRows.sort((a, b) => b - a);
							this.selectedRows.forEach(index => { this.tableData.splice(index, 1); });
							this.selectedRows = [];
							this.allSelected = false;
							uni.hideLoading();
							uni.showToast({ title: '删除成功', icon: 'success' });
						}
					}
				});
			},
			
			// 新增一行空记录
			addNewRow() {
				if (!this.canEdit) {
					uni.showToast({
						title: '无权限编辑',
						icon: 'none'
					});
					return;
				}
				const row = {
					code: '',
					name: '',
					spec: '',
					unit: ''
				};
				this.tableData.push(row);
			},
			
			// 下载物料分类 Excel 模板
			downloadTemplate() {
				const templateData = [
					['物料编码', '物料名称', '规格型号', '单位'],
					['GL001', '光缆', 'GYTA-12B1', '条'],
					['GL002', '光缆', 'GYTA-24B1', '条'],
					['GLJT001', '光缆接头盒', '12芯', '个'],
					['GFLQ001', '光缆分路器', '1:2 PLC', '个'],
					['WX001', '尾纤', 'SC-SC 1M', '根']
				];
				
				const csvContent = templateData.map(row => row.join(',')).join('\n');
				
				try {
					if (typeof document !== 'undefined' && document.createElement) {
						const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
						
						const link = document.createElement('a');
						const url = URL.createObjectURL(blob);
						link.setAttribute('href', url);
						link.setAttribute('download', '物料分类模板.csv');
						link.style.visibility = 'hidden';
						document.body.appendChild(link);
						link.click();
						document.body.removeChild(link);
						
						uni.showToast({
							title: '模板下载成功',
							icon: 'success'
						});
					} else {
						this.showTemplateContent(csvContent);
					}
				} catch (error) {
					console.error('下载模板异常:', error);
					this.showTemplateContent(csvContent);
				}
			},
			
			// 以弹窗形式展示模板内容，便于复制
			showTemplateContent(csvContent) {
				uni.showModal({
					title: '模板内容',
					content: '以下为模板示例内容（可复制到 Excel 或文本编辑器中）：\n' + csvContent,
					showCancel: true,
					cancelText: '取消',
					confirmText: '复制内容',
					success: (res) => {
						if (res.confirm) {
							try {
								if (typeof navigator !== 'undefined' && navigator.clipboard) {
									navigator.clipboard.writeText(csvContent).then(() => {
										uni.showToast({
											title: '内容已复制',
											icon: 'success'
										});
									});
								} else {
									uni.showToast({
										title: '当前环境不支持复制',
										icon: 'none'
									});
								}
							} catch (error) {
								uni.showToast({
									title: '复制失败',
									icon: 'none'
								});
							}
						}
					}
				});
			},
			
			// 导入本地文件数据
			importData() {
				if (!this.canEdit) {
					uni.showToast({
						title: '无权限导入',
						icon: 'none'
					});
					return;
				}
				console.log('开始选择要导入的文件，支持后缀: ', ['.xlsx', '.xls', '.csv']);
				// 使用 uni-app 的 chooseFile API 选择 Excel/CSV 文件
				uni.chooseFile({
					count: 1,
					extension: ['.xlsx', '.xls', '.csv'],
					success: (res) => {
						console.log('选择文件成功，返回结果:', res);
						const file = res.tempFiles[0];
						if (file) {
							this.handleFileImport(file);
						}
					},
					fail: (err) => {
						console.error('选择文件失败', err);
						uni.showToast({
							title: '选择文件失败',
							icon: 'none'
						});
					}
				});
			},
			
			// 处理选择后的文件并确认是否导入
			handleFileImport(file) {
				console.log('准备导入文件:', file.name);
				
				// 简单校验文件扩展名
				const fileName = file.name.toLowerCase();
				const isValidFile = fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.csv');
				
				if (!isValidFile) {
					uni.showToast({
						title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
						icon: 'none'
					});
					return;
				}
				
				// 弹窗确认是否导入该文件
				uni.showModal({
					title: '导入确认',
					content: '确认导入文件 "' + file.name + '" 中的数据到物料分类吗？',
					success: (res) => {
						if (res.confirm) {
							this.parseExcelFile(file);
						}
					}
				});
			},
			
			// 读取并解析 Excel/CSV 文件
			parseExcelFile(file) {
				uni.showLoading({
					title: '正在解析文件...'
				});
				
				console.log('待解析的文件对象:', file);
				
				// 首选使用浏览器 FileReader API 读取文件
				if (typeof FileReader !== 'undefined') {
					this.readFileWithWebAPI(file);
				} else if (uni && uni.getFileSystemManager) {
					// 在小程序/APP 环境下使用 uni.getFileSystemManager 读取文件
					this.readFileWithUniAPI(file);
				} else {
					// 无法通过以上方式读取时，使用兜底方案
					this.fallbackFileRead(file);
				}
			},
			
			// 使用浏览器 FileReader 读取文件
			readFileWithWebAPI(file) {
				const fileReader = new FileReader();
				
				fileReader.onload = (e) => {
					try {
						const data = e.target.result;
						const fileType = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'excel';
						this.processFileData(data, file.name, fileType);
					} catch (error) {
						console.error('解析文件内容出错:', error);
						uni.hideLoading();
						uni.showToast({
							title: '解析文件内容失败',
							icon: 'none'
						});
					}
				};
				
				fileReader.onerror = () => {
					uni.hideLoading();
					uni.showToast({
						title: '文件读取失败',
						icon: 'none'
					});
				};
				
				// 根据文件类型选择不同的读取方式
				if (file.name.toLowerCase().endsWith('.csv')) {
					// CSV 文件读取为二进制，后续按编码自行解码
					fileReader.readAsArrayBuffer(file);
				} else {
					fileReader.readAsArrayBuffer(file);
				}
			},
			
			// 使用 uni-app 文件系统 API 读取文件
			readFileWithUniAPI(file) {
				try {
					const fs = uni.getFileSystemManager();
					let data;
					if (file.name.toLowerCase().endsWith('.csv')) {
						// 将 CSV 文件读取为 UTF-8 文本
						data = fs.readFileSync(file.path, 'utf8');
						this.processFileData(data, file.name, 'csv');
					} else {
						// 将 Excel 文件读取为二进制 ArrayBuffer
						data = fs.readFileSync(file.path, null);
						this.processFileData(data, file.name, 'excel');
					}
				} catch (error) {
					console.error('uni-app 读取文件失败:', error);
					uni.hideLoading();
					this.fallbackFileRead(file);
				}
			},
			// 处理读取到的文件数据并进行校验
			async processFileData(data, fileName, fileType) {
				let parsedData = [];
				
				const lowerName = (fileName || '').toLowerCase();
				const isSupported = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls') || lowerName.endsWith('.csv');
				
				if (!isSupported) {
					uni.hideLoading();
					uni.showToast({
						title: '仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件',
						icon: 'none'
					});
					return;
				}
				
				parsedData = this.parseExcel(data, fileName);
				
				if (!parsedData || parsedData.length === 0) {
					uni.hideLoading();
					uni.showToast({
						title: '导入的数据为空或无有效行',
						icon: 'none'
					});
					return;
				}
				
				const validation = await this.validateImportData(parsedData).catch(error => {
					console.error('校验导入数据出错:', error);
					uni.hideLoading();
					uni.showToast({
						title: '校验导入数据失败',
						icon: 'none'
					});
					return null;
				});
				
				if (!validation) {
					return;
				}
				
				if (validation.errors && validation.errors.length > 0) {
					uni.hideLoading();
					const errorMsg = validation.errors.slice(0, 5).join('\n') +
						(validation.errors.length > 5
							? '\n...还有 ' + (validation.errors.length - 5) + ' 条错误未显示'
							: '');
					
					uni.showModal({
						title: '导入数据校验失败',
						content: errorMsg,
						showCancel: true,
						cancelText: '取消',
						confirmText: '继续导入',
						success: (res) => {
							if (res.confirm && validation.validData && validation.validData.length > 0) {
								this.tableData = validation.validData;
								uni.showToast({
									title: '已导入 ' + validation.validData.length + ' 条有效数据',
									icon: 'success'
								});
							}
						}
					});
				} else if (validation.hasConflicts) {
					uni.hideLoading();
					this.showConflictDialog(validation);
				} else {
					this.tableData = validation.validData || [];
					uni.hideLoading();
					
					let message = '成功导入 ' + this.tableData.length + ' 条数据';
					if (validation.duplicates && validation.duplicates.length > 0) {
						message += '，其中有 ' + validation.duplicates.length + ' 条重复记录';
					}
					
					uni.showToast({
						title: message,
						icon: 'success'
					});
				}
			},
			// 按字节内容尝试识别文件编码并返回文本
			decodeFileContent(arrayBuffer, fileName) {
				console.log('开始解析文件内容用于编码识别:', fileName);
				
				const uint8Array = new Uint8Array(arrayBuffer);
				console.log('文件字节长度:', uint8Array.length);
				console.log(
					'前 20 个字节:',
					Array.from(uint8Array.slice(0, 20))
						.map(b => b.toString(16).padStart(2, '0'))
						.join(' ')
				);
				// 处理 BOM，并确定解码起始位置
				let startIndex = 0;
				let detectedEncoding = null;
				
				// UTF-8 BOM: EF BB BF
				if (uint8Array.length >= 3 && 
					uint8Array[0] === 0xEF && 
					uint8Array[1] === 0xBB && 
					uint8Array[2] === 0xBF) {
					detectedEncoding = 'utf-8';
					startIndex = 3;
					console.log('检测到 UTF-8 BOM');
				}
				// UTF-16 LE BOM: FF FE
				else if (uint8Array.length >= 2 && 
						 uint8Array[0] === 0xFF && 
						 uint8Array[1] === 0xFE) {
					detectedEncoding = 'utf-16le';
					startIndex = 2;
					console.log('检测到 UTF-16 LE BOM');
				}
				// UTF-16 BE BOM: FE FF
				else if (uint8Array.length >= 2 && 
						 uint8Array[0] === 0xFE && 
						 uint8Array[1] === 0xFF) {
					detectedEncoding = 'utf-16be';
					startIndex = 2;
					console.log('检测到 UTF-16 BE BOM');
				}
				
				// 去掉 BOM 后的有效数据数组
				const dataArray = uint8Array.slice(startIndex);
				
				// 如果基于 BOM 已经识别出了编码，先用 UTF-8 直接尝试解码
				if (detectedEncoding) {
					try {
						const decoder = new TextDecoder('utf-8');
						const text = decoder.decode(dataArray);
						console.log('使用 BOM 检测到的编码 ' + detectedEncoding + ' 解码成功');
						return text;
					} catch (e) {
						console.log(
							'使用 BOM 编码 ' + detectedEncoding + ' 解码失败:',
							(e && e.message) ? e.message : e
						);
					}
				}
				
				// 使用自定义检测逻辑再次识别编码
				const detectedEnc = this.detectEncoding(dataArray);
				console.log('自定义检测到的编码:', detectedEnc);
				
				// 如果检测出了编码，优先按该编码解码
				if (detectedEnc) {
					try {
						if (detectedEnc === 'gbk' || detectedEnc === 'gb2312') {
							// 使用 GBK/GB2312 解码
							const text = this.decodeGBK(dataArray);
							if (this.isValidText(text)) {
								console.log('使用编码 ' + detectedEnc + ' 解码文本成功');
								return text;
							}
						} else {
							const decoder = new TextDecoder('utf-8');
							const text = decoder.decode(dataArray);
							if (this.isValidText(text)) {
								console.log('使用编码 ' + detectedEnc + ' 解码文本成功');
								return text;
							}
						}
					} catch (e) {
						console.log(
							'使用编码 ' + detectedEnc + ' 解码失败:',
							(e && e.message) ? e.message : e
						);
					}
				}
				
				// 回退：按常见编码依次尝试解码
				const standardEncodings = ['utf-8', 'utf-16le', 'utf-16be'];
				for (const enc of standardEncodings) {
					try {
						console.log('尝试使用常见编码解码:', enc);
						const decoder = new TextDecoder('utf-8');
						const text = decoder.decode(dataArray);
						
						if (this.isValidText(text)) {
							console.log('使用编码 ' + enc + ' 解码文本成功');
							return text;
						}
					} catch (e) {
						console.log(
							'使用编码 ' + enc + ' 解码失败:',
							(e && e.message) ? e.message : e
						);
						continue;
					}
				}
				
				// 最后兜底：强制按 GBK 解码一次
				console.log('回退：尝试按 GBK 解码');
				const gbkText = this.decodeGBK(dataArray);
				if (this.isValidText(gbkText)) {
					console.log('使用 GBK 解码文本成功');
					return gbkText;
				}
				
				// 如果仍然无法识别，最后按 UTF-8 直接解码
				console.log('回退：按 UTF-8 解码');
				const decoder = new TextDecoder('utf-8');
				return decoder.decode(dataArray);
			},
			
			// 根据字节分布大致判断文本编码（UTF-8 / GBK）
			detectEncoding(uint8Array) {
				// 扫描前若干字节，判断是否存在高位字节（非 ASCII）
				let hasHighBytes = false;
				let highByteCount = 0;
				
				for (let i = 0; i < Math.min(1000, uint8Array.length); i++) {
					if (uint8Array[i] > 127) {
						hasHighBytes = true;
						highByteCount++;
					}
				}
				
				if (!hasHighBytes) {
					return 'utf-8'; // 仅包含 ASCII 字符，按 UTF-8 处理
				}
				
				// 计算 UTF-8 和 GBK 各自的“匹配得分”
				let utf8Score = this.calculateUTF8Score(uint8Array);
				console.log('UTF-8 得分:', utf8Score);
				
				let gbkScore = this.calculateGBKScore(uint8Array);
				console.log('GBK 得分:', gbkScore);
				
				// 根据得分大小选择更可能的编码
				if (utf8Score > 0.8) {
					return 'utf-8';
				} else if (gbkScore > 0.6) {
					return 'gbk';
				} else if (utf8Score > gbkScore) {
					return 'utf-8';
				} else {
					return 'gbk';
				}
			},
			// 计算 UTF-8 编码的匹配得分
			calculateUTF8Score(uint8Array) {
				let validSequences = 0;
				let totalSequences = 0;
				
				for (let i = 0; i < uint8Array.length; i++) {
					const byte = uint8Array[i];
					
					if (byte < 128) {
						// ASCII 字节，跳过
						continue;
					}
					
					totalSequences++;
					
					// 尝试按 UTF-8 多字节序列规则匹配
					if ((byte & 0xE0) === 0xC0) {
						// 2 字节序列
						if (i + 1 < uint8Array.length && (uint8Array[i + 1] & 0xC0) === 0x80) {
							validSequences++;
							i += 1;
						}
					} else if ((byte & 0xF0) === 0xE0) {
						// 3 字节序列
						if (i + 2 < uint8Array.length && 
							(uint8Array[i + 1] & 0xC0) === 0x80 && 
							(uint8Array[i + 2] & 0xC0) === 0x80) {
							validSequences++;
							i += 2;
						}
					} else if ((byte & 0xF8) === 0xF0) {
						// 4 字节序列
						if (i + 3 < uint8Array.length && 
							(uint8Array[i + 1] & 0xC0) === 0x80 && 
							(uint8Array[i + 2] & 0xC0) === 0x80 && 
							(uint8Array[i + 3] & 0xC0) === 0x80) {
							validSequences++;
							i += 3;
						}
					}
				}
				
				return totalSequences > 0 ? validSequences / totalSequences : 0;
			},
			// 计算 GBK 编码的匹配得分
			calculateGBKScore(uint8Array) {
				let validPairs = 0;
				let totalPairs = 0;
				
				for (let i = 0; i < uint8Array.length - 1; i++) {
					const byte1 = uint8Array[i];
					const byte2 = uint8Array[i + 1];
					
					if (byte1 > 127) {
						totalPairs++;
						if ((byte1 >= 0xA1 && byte1 <= 0xFE) && 
							(byte2 >= 0xA1 && byte2 <= 0xFE)) {
							validPairs++;
						} else if ((byte1 >= 0x81 && byte1 <= 0xFE) && 
								   ((byte2 >= 0x40 && byte2 <= 0x7E) || (byte2 >= 0x80 && byte2 <= 0xFE))) {
							validPairs++;
						}
						i++;
					}
				}
				
				return totalPairs > 0 ? validPairs / totalPairs : 0;
			},
			// 按 GBK 映射将字节数组解码为文本
			decodeGBK(uint8Array) {
				let result = ''
				for (let i = 0; i < uint8Array.length; i++) {
					const b1 = uint8Array[i]
					if (b1 < 128) {
						result += String.fromCharCode(b1)
						continue
					}
					if (i + 1 < uint8Array.length) {
						const b2 = uint8Array[i + 1]
						const code = (b1 << 8) | b2
						if (this.isValidGBKCode(code)) {
							const uni = this.gbkToUnicode(code)
							if (uni) {
								result += String.fromCharCode(uni)
							} else {
								result += '?'
							}
							i++
						} else {
							result += '?'
						}
					} else {
						result += '?'
					}
				}
				return result
			},
			// 判断是否为合法的 GBK 编码范围
			isValidGBKCode(code) {
				const high = (code >> 8) & 0xFF;
				const low = code & 0xFF;
				
				return (high >= 0xA1 && high <= 0xFE && low >= 0xA1 && low <= 0xFE) ||
					   (high >= 0x81 && high <= 0xFE && ((low >= 0x40 && low <= 0x7E) || (low >= 0x80 && low <= 0xFE)));
			},
			// 将常见 GBK 编码转换为对应的 Unicode 码位
			gbkToUnicode(gbkCode) {
				const commonMappings = {
					0xB1E0: 0x7F16,
					0xC2EB: 0x7801,
					0xCEEF: 0x7269,
					0xC1CF: 0x6599,
					0xC3FB: 0x540D,
					0xB3C6: 0x79F0,
					0xB9E6: 0x89C4,
					0xB8F1: 0x683C,
					0xD0CD: 0x578B,
					0xBAC5: 0x53F7,
					0xB5A5: 0x5355,
					0xCEBB: 0x4F4D,
					0xB8D6: 0x94A2,
					0xBDEE: 0x7B4B,
					0xCBE2: 0x6C34,
					0xC4E0: 0x6CE5,
					0xC9B0: 0x6C99,
					0xCAAF: 0x77F3,
					0xBBEC: 0x6DF7,
					0xC4FD: 0x51DD,
					0xCDC1: 0x571F,
					0xD7A9: 0x7816,
					0xBFE9: 0x5757,
					0xB1EA: 0x6807,
					0xD7BC: 0x51C6,
					0xB6D6: 0x5428,
					0xC1A2: 0x7ACB,
					0xB7BD: 0x65B9,
					0xC3D7: 0x7C73
				};
				
				const val = commonMappings[gbkCode];
				return val != null ? val : null;
			},
			// 判断文本是否为有效可读内容
			isValidText(text) {
				const s = (text !== null && text !== undefined) ? String(text) : '';
				if (s.length === 0) return false;
				
				// 检查是否包含常见中文字符
				const chineseRegex = /[\u4e00-\u9fa5]/;
				const hasChinese = chineseRegex.test(text);
				
				// 统计不可见或非法字符比例
				const invalidChars = text.match(/[\uFFFD\u0000-\u001F]/g);
				const invalidRatio = invalidChars ? invalidChars.length / text.length : 0;
				
				// 无效字符比例过高则视为乱码
				return invalidRatio < 0.1;
			},
			
			// 文件读取失败时的兜底处理
			fallbackFileRead(file) {
				console.log('标准读取失败，改为加载示例数据');
				
				const sampleData = [
                    { code: 'GL001', name: '光缆', spec: 'GYTA-12B1', unit: '条' },
                    { code: 'GL002', name: '光缆', spec: 'GYTA-24B1', unit: '条' },
                    { code: 'GLJT001', name: '光缆接头盒', spec: '12芯', unit: '个' }
                ];
				
				uni.hideLoading();
				uni.showModal({
					title: '文件读取失败',
					content: '当前环境无法正常读取文件，是否加载示例数据用于测试？',
					showCancel: true,
					success: (res) => {
						if (res.confirm) {
							this.tableData = sampleData;
							uni.showToast({
								title: '示例数据已加载',
								icon: 'success'
							});
						}
					}
				});
            },
			
			// 解析简单的 CSV 文本为数组数据
			parseCSV(csvText) {
				console.log('开始按行解析 CSV 文本');
				const result = [];
					
                const lines = csvText.split(/\r?\n/);
                console.log(`CSV 行数: ${lines.length}`);
                    
				let headerRowIndex = -1;
				const possibleHeaders = ['物料编码', 'code', '编码', '物料名称', 'name', '名称'];
				
                for (let i = 0; i < Math.min(5, lines.length); i++) {
                    const line = lines[i].toLowerCase();
					if (possibleHeaders.some(header => line.includes(header.toLowerCase()))) {
						headerRowIndex = i;
						console.log(`检测到表头行: 第 ${i + 1} 行`);
						break;
					}
				}
				
				if (headerRowIndex === -1) {
					headerRowIndex = 0;
					console.log('未显式检测到表头行，默认使用第 1 行');
				}
				
				for (let i = headerRowIndex + 1; i < lines.length; i++) {
					const line = lines[i].trim();
					if (line.length === 0) continue;
					
					const columns = this.parseCSVLine(line);
					
					if (columns.length >= 4) {
						const code = columns[0].trim().replace(/['"]/g, '');
						const name = columns[1].trim().replace(/['"]/g, '');
						const spec = columns[2].trim().replace(/['"]/g, '');
						const unit = columns[3].trim().replace(/['"]/g, '');
						
						if (code && name && spec && unit) {
							result.push({
								code: code,
								name: name,
								spec: spec,
								unit: unit
							});
						}
					}
				}
				
				console.log(`CSV解析完成，共 ${result.length} 条有效记录`);
				return result;
			},
			
			// 解析一行 CSV 文本
			parseCSVLine(line) {
				const result = [];
				let current = '';
				let inQuotes = false;
				
				for (let i = 0; i < line.length; i++) {
					const char = line[i];
					
					if (char === '"') {
						inQuotes = !inQuotes;
					} else if (char === ',' && !inQuotes) {
						result.push(current);
						current = '';
					} else {
						current += char;
					}
				}
				
				// 推入最后一个字段
				result.push(current);
				
				return result;
			},
			
			// 解析 Excel 或 CSV 文件
			parseExcel(arrayBuffer, fileName) {
				try {
					console.log('开始解析文件内容', fileName, '文件字节长度', arrayBuffer.byteLength);
					
					// 检查文件内容是否为空
					if (arrayBuffer === null || arrayBuffer === undefined || arrayBuffer.byteLength === 0) {
						throw new Error('文件内容为空');
					}
					
					const uint8Array = new Uint8Array(arrayBuffer);
					
					// 检测文件类型（XLSX / XLS / CSV）
					const isXlsx = uint8Array[0] === 0x50 && uint8Array[1] === 0x4B; // PK header (ZIP)
					const isXls = uint8Array[0] === 0xD0 && uint8Array[1] === 0xCF; // OLE header
					const isCsv = fileName.toLowerCase().endsWith('.csv');
					
					console.log('文件类型检测结果', { isXlsx, isXls, isCsv });
					
					let result = null;
					
					if (isCsv) {
						result = this.parseCsvFile(uint8Array);
					} else if (isXlsx) {
						result = this.parseXlsxFileStrict(uint8Array);
					} else if (isXls) {
						result = this.parseXlsFileStrict(uint8Array);
					} else {
						throw new Error('仅支持 Excel(.xlsx, .xls) 或 CSV(.csv) 文件');
					}
					
					// 检查解析结果有效性
					if (result === null || result === undefined || !result.headers || !result.data) {
						throw new Error('文件解析结果无效，请检查 Excel/CSV 文件内容');
					}
					
					// 校验表头是否符合要求
					this.validateExcelHeaders(result.headers);
					
					console.log('Excel/CSV 解析成功，数据行数', result.data.length);
					return result.data;
					
				} catch (error) {
					console.error('Excel/CSV 解析失败:', error);
					throw error;
				}
			},
			
			// 简单检测文本编码
			detectEncodingSimple(uint8Array) {
				// 检测 BOM
				if (uint8Array.length >= 3 && 
					uint8Array[0] === 0xEF && uint8Array[1] === 0xBB && uint8Array[2] === 0xBF) {
					return 'utf-8-bom';
				}
				
				// 扫描前若干字节，判断是否存在高位字节（非 ASCII）
				let hasHighBytes = false;
				for (let i = 0; i < Math.min(uint8Array.length, 1000); i++) {
					if (uint8Array[i] > 127) {
						hasHighBytes = true;
						break;
					}
				}
				
				if (!hasHighBytes) {
					return 'ascii'; // 纯 ASCII 文本
				}
				
				// 尝试按 UTF-8 解码
				try {
					const decoder = new TextDecoder('utf-8');
					decoder.decode(uint8Array);
					return 'utf-8';
				} catch (e) {
					// UTF-8 解码失败，回退为 GBK
					return 'gbk';
				}
			},
			
			// 解析 CSV 文件
            parseCsvFile(uint8Array) {
                try {
					// 先检测编码
					const encoding = this.detectEncodingSimple(uint8Array);
					console.log('检测到 CSV 文件编码', encoding);
					
					let content;
					switch (encoding) {
						case 'utf-8-bom':
							console.log('按 UTF-8 BOM 解码');
							content = new TextDecoder('utf-8').decode(uint8Array);
							break;
						case 'utf-8':
							console.log('按 UTF-8 解码');
							content = new TextDecoder('utf-8').decode(uint8Array);
							break;
						case 'gbk':
							console.log('按 GBK 解码');
							try {
								content = this.decodeGBK(uint8Array);
							} catch (e) {
								// GBK 解码失败，尝试 GB2312
								console.log('GBK 解码失败，尝试 GB2312');
								try {
									content = this.decodeGBK(uint8Array);
								} catch (e2) {
									// 多种编码均失败，最终按 UTF-8 解码
									console.log('多种编码均失败，按 UTF-8 解码');
									content = new TextDecoder('utf-8').decode(uint8Array);
								}
							}
							break;
						case 'ascii':
						default:
							console.log('按 UTF-8 解码（ASCII 兼容）');
							content = new TextDecoder('utf-8').decode(uint8Array);
							break;
					}
					
					console.log('CSV 文件前 200 个字符预览:', content.substring(0, 200));
					
					// 按行拆分并去除空行
					const lines = content.split(/\r?\n/).filter(line => line.trim());
					
					if (lines.length < 2) {
						throw new Error('CSV 文件内容格式不正确，至少需要表头和一行数据');
					}
					
					// 解析表头
					const headers = this.parseCsvLine(lines[0]);
					console.log('CSV 表头字段:', headers);
					
					// 解析数据行
                    const data = [];
                    for (let i = 1; i < lines.length; i++) {
                        const row = this.parseCsvLine(lines[i]);
                        if (row.length > 0 && row.some(cell => cell.trim())) {
                            const rowData = { code: '', name: '', spec: '', unit: '' };
                            
                            // 根据列顺序映射到编码/名称/规格/单位
                            for (let j = 0; j < Math.min(row.length, headers.length); j++) {
                                if (j === 0) rowData.code = row[j] != null ? row[j].trim() : '';
                                else if (j === 1) rowData.name = row[j] != null ? row[j].trim() : '';
                                else if (j === 2) rowData.spec = row[j] != null ? row[j].trim() : '';
                                else if (j === 3) rowData.unit = row[j] != null ? row[j].trim() : '';
                            }
                            
                            data.push(rowData);
                        }
                    }
					
					console.log(`CSV 解析完成，表头数量: ${headers.length}，数据行数: ${data.length}`);
					return { headers, data };
					
				} catch (error) {
					console.log('CSV 解析出现错误:', error);
					const errAny = error || {};
					const errMsg = errAny?.message;
					throw new Error(`CSV 文件解析错误: ${errMsg != null ? errMsg : ''}`);
				}
			},
			
			parseCsvLine(line) {
				const result = [];
				let current = '';
				let inQuotes = false;
				
				for (let i = 0; i < line.length; i++) {
					const char = line[i];
					
					if (char === '"') {
						if (inQuotes && line[i + 1] === '"') {
							current += '"';
							i++;
						} else {
							inQuotes = !inQuotes;
						}
					} else if (char === ',' && !inQuotes) {
						result.push(current);
						current = '';
					} else {
						current += char;
					}
				}
				
				result.push(current);
				
				return result;
			},
			
			// 校验 Excel/CSV 表头字段
			validateExcelHeaders(headers) {
				console.log('开始校验表头字段', headers);
				
				// 必须存在至少一个表头
				if (headers === null || headers === undefined || headers.length === 0) {
					throw new Error('表头为空，无法导入数据');
				}
				
				console.log('表头字段数量', headers.length);
			},
			
			// 解析 XLSX 文件（从 ZIP 包中提取文本尝试重建表格）
			parseXlsxFileStrict(uint8Array) {
				console.log('开始解析 XLSX 文件');
				
				try {
					// 从 ZIP 内容中提取可能的单元格文本
					const extractedContent = this.extractXlsxContent(uint8Array);
					const extractedTexts = extractedContent != null ? extractedContent : [];
					
					console.log('提取到的文本示例:', extractedTexts.slice(0, 20));
					
					if (extractedTexts.length < 4) {
						throw new Error('Excel 文件内容不完整，无法解析出有效的表头和数据');
					}
					
					// 尝试推断列数
					let columnCount = 4;
					for (let testCols = 4; testCols <= Math.min(8, extractedTexts.length); testCols++) {
						if (extractedTexts.length % testCols === 0) {
							columnCount = testCols;
							break;
						}
					}
					
					// 取前若干项作为表头
					const headers = extractedTexts.slice(0, columnCount);
					const data = [];
					
					for (let i = columnCount; i < extractedTexts.length - (columnCount - 1); i += columnCount) {
						const rowData = {};
						let hasValidData = false;
						
						for (let j = 0; j < columnCount; j++) {
							const cellValue = extractedTexts[i + j];
							if (cellValue != null && cellValue.toString().trim().length > 0) {
								hasValidData = true;
							}
							
							// 娴ｈ法鏁ら柅姘辨暏閻ㄥ嫬鐡у▓闈涙倳
							if (j === 0) rowData.code = cellValue != null ? cellValue.toString().trim() : '';
							else if (j === 1) rowData.name = cellValue != null ? cellValue.toString().trim() : '';
							else if (j === 2) rowData.spec = cellValue != null ? cellValue.toString().trim() : '';
							else if (j === 3) rowData.unit = cellValue != null ? cellValue.toString().trim() : '';
							else rowData[`col${j}`] = cellValue != null ? cellValue.toString().trim() : '';
						}
						
						if (hasValidData) {
							data.push(rowData);
						}
					}
					
					console.log('XLSX 解析成功，表头和数据行数', headers, data.length);
					return { headers, data };
					
				} catch (error) {
					console.error('XLSX 解析失败:', error);
					throw error;
				}
			},
			
			// 从 XLSX 二进制内容中提取可能的文本
			extractXlsxContent(uint8Array) {
				try {
					const decoder = new TextDecoder('utf-8');
					const content = decoder.decode(uint8Array);
					
					const extractedTexts = [];
					
					// 先提取可能的中文片段
					const chineseMatches = content.match(/[\u4e00-\u9fa5]{2,}/g);
					if (chineseMatches) {
						for (const match of chineseMatches) {
							const text = match.trim();
							if (text.length >= 2 && !extractedTexts.includes(text)) {
								extractedTexts.push(text);
							}
						}
					}
					
					// 如果已经提取到中文片段，直接返回
					if (extractedTexts.length > 0) {
						return extractedTexts;
					}
					
					// 再提取字母数字片段，作为可能的英文/编码信息
					const alphanumericMatches = content.match(/[A-Za-z][A-Za-z0-9\-\.]{1,15}/g);
					if (alphanumericMatches) {
						for (const match of alphanumericMatches) {
							const text = match.trim();
							if (text.length >= 2 && text.length <= 20 && !extractedTexts.includes(text)) {
								extractedTexts.push(text);
							}
						}
					}
					
					return extractedTexts;
					
				} catch (error) {
					console.error('从 XLSX 内容提取文本失败:', error);
					return [];
				}
			},
			

			
			// 判断单元格文本是否为有效内容
			isValidCellText(text) {
				if (text === null || text === undefined || typeof text !== 'string') return false;
				const trimmed = String(text).trim();
				
				// 长度>1 且不包含 HTML 符号，且不是短的纯大写/数字
				return trimmed.length > 1 && 
					   !trimmed.includes('<') && 
					   !trimmed.includes('>') && 
					   !trimmed.includes('/') &&
					   !/^[A-Z0-9]{1,3}$/.test(trimmed);
			},
			
			// 解析 XLS 文件（兼容旧版 Excel）
			parseXlsFileStrict(uint8Array) {
				console.log('开始解析 XLS 文件');
				
				try {
					// 依次尝试多种编码
					const encodings = ['utf-8', 'gbk', 'gb2312', 'utf-16le'];
					
					for (const encoding of encodings) {
						try {
							const decoder = new TextDecoder('utf-8');
							const content = decoder.decode(uint8Array);
							
							const extractedTexts = [];
							
							// 提取中文片段
							const chinesePattern = /[\u4e00-\u9fa5]{2,}/g;
							const chineseMatches = content.match(chinesePattern);
							if (chineseMatches) {
								extractedTexts.push(...chineseMatches);
							}
							
							// 提取字母数字片段
							const alphanumPattern = /[A-Za-z0-9\-\.]{2,}/g;
							const alphanumMatches = content.match(alphanumPattern);
							if (alphanumMatches) {
								const filteredMatches = alphanumMatches.filter(match => 
									!match.includes('Microsoft') &&
									!match.includes('Excel') &&
									!match.includes('Office') &&
									!match.includes('Windows') &&
									match.length < 50
								);
								extractedTexts.push(...filteredMatches);
							}
							
								console.log(`${encoding} 解码得到文本数量`, extractedTexts.length);
								
								if (extractedTexts.length >= 8) {
								// 直接按每 4 个字段还原成表头+数据
								const headers = extractedTexts.slice(0, 4);
								const data = [];
								
								for (let i = 4; i < extractedTexts.length - 3; i += 4) {
									const code = extractedTexts[i];
									const name = extractedTexts[i + 1];
									const spec = extractedTexts[i + 2];
									const unit = extractedTexts[i + 3];
									
									if (this.isValidRowData(code, name, spec, unit)) {
										data.push({
											code: code.toString().trim(),
											name: name.toString().trim(),
											spec: spec.toString().trim(),
											unit: unit.toString().trim()
										});
									}
								}
								
								if (data.length > 0) {
									console.log('XLS 解析成功（文本模式）', headers, data.length);
									return { headers, data };
								}
							}
							
							// 按行拆分，尝试按分隔符还原成 4 列
							const lines = content.split(/[\r\n]+/);
							const validLines = [];
							
							for (const line of lines) {
								const separators = ['\t', ',', '|', ';'];
								for (const sep of separators) {
									const parts = line.split(sep);
									if (parts.length >= 4) {
										const cleanParts = parts.map(p => p.trim()).filter(p => p.length > 0);
										if (cleanParts.length >= 4) {
											validLines.push(cleanParts.slice(0, 4));
											break;
										}
									}
								}
							}
							
							if (validLines.length >= 1) {
								console.log(`${encoding} 按分隔符拆分得到行数`, validLines.length);
								
								const headers = validLines[0];
								const data = [];
								
								for (let i = 1; i < validLines.length; i++) {
									const parts = validLines[i];
									if (parts.length >= 4) {
										const code = parts[0];
										const name = parts[1];
										const spec = parts[2];
										const unit = parts[3];
										
										if (this.isValidRowData(code, name, spec, unit)) {
											data.push({
												code: code.toString().trim(),
												name: name.toString().trim(),
												spec: spec.toString().trim(),
												unit: unit.toString().trim()
											});
										}
									}
								}
								
								console.log('XLS 解析成功（分隔符模式）', headers, data.length);
								return { headers, data };
							}
						} catch (e) {
							console.log(`${encoding} 解码尝试失败:`, ((e && e.message) ? e.message : e));
							continue;
						}
					}
					
					throw new Error('无法从 XLS 文件中解析出有效的分类数据');
					
				} catch (error) {
					console.error('XLS 解析失败:', error);
					throw error;
				}
			},
			

			
			// 在文本数组中查找表头起始下标
			findHeaderIndex(texts) {
				const headerKeywords = ['编码', '名称', '规格', '单位', 'code', 'name', 'spec', 'unit'];
				
				for (let i = 0; i < texts.length - 3; i++) {
					const group = texts.slice(i, i + 4);
					let matchCount = 0;
					
					for (const text of group) {
						for (const keyword of headerKeywords) {
							if (text.toLowerCase().includes(keyword.toLowerCase())) {
								matchCount++;
								break;
							}
						}
					}
					
					if (matchCount >= 2) {
						console.log('命中表头候选位置', i, group);
						return i;
					}
				}
				
				return -1;
			},
			
			// 在按行分割的数组中查找数据起始行
			findDataStartIndex(lines) {
				const headerKeywords = ['编码', '名称', '规格', '单位', 'code', 'name', 'spec', 'unit'];
				
				for (let i = 0; i < lines.length; i++) {
					const line = lines[i];
					let isHeader = false;
					
					for (const part of line) {
						for (const keyword of headerKeywords) {
							if (part.toLowerCase().includes(keyword.toLowerCase())) {
								isHeader = true;
								break;
							}
						}
						if (isHeader) break;
					}
					
					if (isHeader) {
						console.log('检测到表头所在行', i, line);
						return i + 1;
					}
				}
				
				return 0;
			},
			
			// 判断一行数据是否为有效的物料分类记录
			isValidRowData(code, name, spec, unit) {
				const codeStr = (code !== null && code !== undefined) ? String(code) : '';
				const nameStr = (name !== null && name !== undefined) ? String(name) : '';
				const specStr = (spec !== null && spec !== undefined) ? String(spec) : '';
				const unitStr = (unit !== null && unit !== undefined) ? String(unit) : '';
				if (codeStr.length === 0 || nameStr.length === 0 || specStr.length === 0 || unitStr.length === 0) return false;
				
				// 排除表头行等非数据行
				const headerKeywords = ['编码', '名称', '规格', '单位', 'code', 'name', 'spec', 'unit'];
				for (const keyword of headerKeywords) {
					if (codeStr.toLowerCase().includes(keyword.toLowerCase()) ||
						nameStr.toLowerCase().includes(keyword.toLowerCase())) {
						return false;
					}
				}
				
				return true;
			},
			
			// 解码 XML 转义实体
			decodeXmlEntities(text) {
			if (text === null || text === undefined) return text;
				
				return text
					.replace(/&lt;/g, '<')
					.replace(/&gt;/g, '>')
					.replace(/&amp;/g, '&')
					.replace(/&quot;/g, '"')
					.replace(/&apos;/g, "'");
			},
			
            // 校验导入的物料分类数据，并给出错误/警告信息
			async validateImportData(data, forceImport = false) {
                const validData = [];
                const errors = [];
                const warnings = [];
                const duplicates = [];
				
				// 查询云端已存在的物料分类，用于做重复校验
                let existingMaterials = [];
                try {
                    const result = await uniCloud.callFunction({
                        name: 'material-category',
                        data: {
                            action: 'list',
                            pageSize: 1000,
                            pageNum: 1
                        }
                    });
                    
                    if (result && result.result && result.result.code === 200) {
						const rd = result.result.data;
                        existingMaterials = rd && Array.isArray(rd.list) ? rd.list : [];
                    }
                } catch (error) {
                    console.warn('获取云端物料分类列表失败:', error);
                }
                
                data.forEach((item, index) => {
					const rowNum = index + 2; // 第一行是表头，所以数据从第 2 行开始
					const validItem = { ...item };
					let hasError = false;
					let hasWarning = false;
					
					// 校验编码字段
					const codeStr = (item.code !== null && item.code !== undefined) ? String(item.code).trim() : '';
					if (codeStr.length === 0) {
						errors.push(`第 ${rowNum} 行：编码不能为空`);
						hasError = true;
					} else {
						validItem.code = codeStr;
						
						// 只允许字母、数字、下划线、短横线
						if (!/^[A-Za-z0-9\-_]+$/.test(validItem.code)) {
							errors.push(`第 ${rowNum} 行：编码 "${validItem.code}" 只能包含字母、数字、下划线和中划线`);
							hasError = true;
						}
						
						// 长度限制
						if (validItem.code.length > 50) {
							errors.push(`第 ${rowNum} 行：编码 "${validItem.code}" 长度不能超过 50 个字符`);
							hasError = true;
						}
						
						// 当前导入的数据中不允许重复编码
						const duplicateIndex = validData.findIndex(existing => existing.code === validItem.code);
						if (duplicateIndex !== -1) {
							errors.push(`第 ${rowNum} 行：编码 "${validItem.code}" 在导入数据中重复`);
							hasError = true;
						}
					}
					
					// 校验名称字段
					const nameStr = (item.name !== null && item.name !== undefined) ? String(item.name).trim() : '';
					if (nameStr.length === 0) {
						errors.push(`第 ${rowNum} 行：名称不能为空`);
						hasError = true;
					} else {
						validItem.name = nameStr;
						
						// 名称长度限制
						if (validItem.name.length > 100) {
							errors.push(`第 ${rowNum} 行：名称 "${validItem.name}" 长度不能超过 100 个字符`);
							hasError = true;
						}
					}
					
					// 校验规格字段（允许为空，只做长度限制）
					const specStr = (item.spec !== null && item.spec !== undefined) ? String(item.spec).trim() : '';
					validItem.spec = specStr;
					if (validItem.spec.length > 100) {
						errors.push(`第 ${rowNum} 行：规格长度不能超过 100 个字符`);
						hasError = true;
					}
					
					// 校验计量单位
					const unitStr = (item.unit !== null && item.unit !== undefined) ? String(item.unit).trim() : '';
					if (unitStr.length === 0) {
						errors.push(`第 ${rowNum} 行：计量单位不能为空`);
						hasError = true;
					} else {
						validItem.unit = unitStr;
						if (validItem.unit.length > 20) {
							errors.push(`第 ${rowNum} 行：计量单位长度不能超过 20 个字符`);
							hasError = true;
						}
					}
					
					// 与云端已存在的数据对比，检查是否重复或存在差异
                    if (!hasError && validItem.code !== null && validItem.code !== undefined && String(validItem.code).trim().length > 0) {
                        const existingItem = existingMaterials.find(existing => existing.code === validItem.code);
                        
                        if (existingItem) {
                            const isCompleteMatch = 
                                existingItem.code === validItem.code &&
                                existingItem.name === validItem.name &&
                                (existingItem.spec != null ? existingItem.spec : '') === (validItem.spec != null ? validItem.spec : '') &&
                                existingItem.unit === validItem.unit;
                            
                            if (isCompleteMatch) {
                                duplicates.push(`第 ${rowNum} 行：编码 ${validItem.code} 在系统中已存在且内容完全一致，将跳过导入`);
                                hasWarning = true;
                            } else {
                                if (!forceImport) {
                                    warnings.push(`第 ${rowNum} 行：编码 ${validItem.code} 在系统中已存在，将覆盖为导入数据。\n  当前：${existingItem.name}/${existingItem.spec != null ? existingItem.spec : ''}/${existingItem.unit}\n  导入：${validItem.name}/${validItem.spec != null ? validItem.spec : ''}/${validItem.unit}`);
                                    hasWarning = true;
                                }
                            }
                        }
                    }
					
					if (!hasError && (!hasWarning || forceImport)) {
						validData.push(validItem);
					}
				});
				
                return { 
                    validData, 
                    errors, 
                    warnings, 
                    duplicates,
                    hasConflicts: warnings.length > 0
                };
            },
			
			// 保存当前表格数据到云端
			async saveData() {
				console.log('开始保存物料分类数据，当前行数:', this.tableData.length);
				
				// 先检查是否存在必填项为空的行
				const emptyRows = this.tableData.filter(item => 
					!item.code || !item.name || !item.unit
				);
				
				if (emptyRows.length > 0) {
					console.log('存在必填字段为空的行数量:', emptyRows.length);
					uni.showToast({
						title: '存在未填写完整的行，请补全必填字段后再保存',
						icon: 'none'
					});
					return;
				}
				
				// 检查编码是否有重复
				const codes = this.tableData.map(item => item.code);
				const duplicateCodes = codes.filter((code, index) => codes.indexOf(code) !== index);
				if (duplicateCodes.length > 0) {
					console.log('存在重复编码:', duplicateCodes);
					uni.showToast({
						title: `存在重复编码：${duplicateCodes.join(', ')}`,
						icon: 'none'
					});
					return;
				}
				
				uni.showLoading({
					title: '正在保存...'
				});
				
				try {
					// 拆分新增记录和已存在记录
					const newItems = this.tableData.filter(item => !item._id);
					const updateItems = this.tableData.filter(item => item._id);
					
					// 批量新增
					if (newItems.length > 0) {
						console.log('准备新增分类记录:', {
							count: newItems.length,
							items: newItems
						});
						
						const addResult = await uniCloud.callFunction({
							name: 'material-category',
							data: {
								action: 'batchAdd',
								data: { materials: newItems }
							}
						});
						
						console.log('批量新增分类结果:', addResult);
						
                        const addCode = addResult?.result?.code;
                        if (addCode !== 0 && addCode !== 200) {
                            console.error('批量新增分类接口返回错误:', addResult?.result);
							const msg = addResult?.result?.message;
                            throw new Error(String(msg != null ? msg : '批量新增分类失败'));
                        }
						
						console.log('批量新增分类成功');
					}
					
					// 更新已存在的记录
					for (const item of updateItems) {
						const updateResult = await uniCloud.callFunction({
							name: 'material-category',
							data: {
								action: 'update',
								data: {
									id: item._id,
									code: item.code,
									name: item.name,
									spec: item.spec,
									unit: item.unit
								}
							}
						});
						
                        const updCode = updateResult?.result?.code;
                        if (updCode !== 0 && updCode !== 200) {
							const msg = updateResult?.result?.message;
                            throw new Error(String(msg != null ? msg : '更新分类失败'));
                        }
					}
					
					// 保存成功后重新加载云端数据
					await this.loadCloudData();
					
					uni.hideLoading();
					uni.showToast({
						title: `保存成功（共 ${this.tableData.length} 条分类）`,
						icon: 'success'
					});
					
					console.log('保存物料分类数据成功');
					
					// 退出编辑状态
					this.isEditing = false;
					this.selectedRows = [];
					this.allSelected = false;
					
				} catch (error) {
					const err = error || {};
					console.error('保存物料分类数据出错', {
						error: err,
						message: err?.message,
						stack: err?.stack,
						tableDataLength: this.tableData.length,
						timestamp: new Date(String(Date.now())).toISOString()
					});
					uni.hideLoading();
					
					let errorMessage = '保存物料分类数据失败';
					let errorDetail = '';
					
					if (err?.result && err.result.message) {
						errorMessage = err.result.message;
						errorDetail = err.result.message;
					} else if (err?.message) {
						errorDetail = err.message;
					}
					
					let suggestion = '';
					if (errorDetail.includes('Network') || errorDetail.includes('网络')) {
						suggestion = '请检查网络连接是否正常，然后重试。';
					} else if (errorDetail.includes('timeout') || errorDetail.includes('超时')) {
						suggestion = '服务器响应超时，请稍后重试。';
					} else if (errorDetail.includes('permission') || errorDetail.includes('权限')) {
						suggestion = '当前账号权限不足，请联系管理员。';
					} else if (errorDetail.includes('duplicate') || errorDetail.includes('已存在') || errorDetail.includes('重复')) {
						suggestion = '表格中可能包含重复的物料编码，请检查后重试。';
					} else if (errorDetail) {
						suggestion = '请根据错误信息检查表格内容或稍后重试。';
					}
					
					if (err?.result && err.result.stack) {
						console.error('保存物料分类数据失败，堆栈信息:', err.result.stack);
					}
					
					const fullMessage = suggestion ? `${errorMessage}\n\n建议：${suggestion}` : errorMessage;
					
					uni.showModal({
						title: '保存失败',
						content: fullMessage,
						showCancel: true,
						cancelText: '取消',
						confirmText: '重试',
						success: (res) => {
							if (res && res.confirm) {
								this.saveData();
							}
						}
					});
				}
			},
			async loadCloudData() {
					console.log('开始从云端加载物料分类数据');
				try {
					uni.showLoading({ title: '正在加载...' });
					
					const result = await uniCloud.callFunction({
						name: 'material-category',
						data: {
							action: 'list',
							pageSize: 1000,
							pageNum: 1
						}
					});
					
					if (result && result.result && (result.result.code === 200 || result.result.code === 0)) {
						const rd = result.result.data;
						const list = rd && Array.isArray(rd.list) ? rd.list : [];
						this.tableData = list;
						console.log(`从云端加载到 ${this.tableData.length} 条物料分类数据`);
						
						if (this.tableData.length === 0) {
							await this.migrateLocalData();
						}
					} else {
						const msg = result?.result?.message;
						throw new Error(String(msg != null ? msg : '加载云端物料分类数据失败'));
					}
				} catch (error) {
					console.error('加载云端物料分类数据失败:', error);
					this.loadLocalDataAsBackup();
				} finally {
					uni.hideLoading();
				}
			},
			
      async migrateLocalData() {
        try {
          const raw = uni.getStorageSync('material_category_data')
          const savedDataStr = raw != null ? String(raw) : ''
          if (savedDataStr.length > 0) {
            const savedData = JSON.parse(savedDataStr);
            if (savedData && savedData.data && Array.isArray(savedData.data) && savedData.data.length > 0) {
              console.log('检测到本地缓存的物料分类数据，开始迁移到云端');
              
                const result = await uniCloud.callFunction({
                  name: 'material-category',
									data: {
										action: 'batchAdd',
										data: { materials: savedData.data }
									}
								});
								
								const addCode = result?.result?.code;
								if (addCode === 0 || addCode === 200) {
									console.log('物料分类数据迁移到云端成功');
									await this.loadCloudData();
									uni.showToast({
										title: '本地物料分类已成功迁移到云端',
										icon: 'success'
									});
								}
						}
					}
				} catch (error) {
					console.error('迁移本地物料分类数据到云端失败:', error);
				}
			},
			
      loadLocalDataAsBackup() {
        try {
          const raw = uni.getStorageSync('material_category_data')
          const savedDataStr = raw != null ? String(raw) : ''
          if (savedDataStr.length > 0) {
            const savedData = JSON.parse(savedDataStr);
            if (savedData && savedData.data && Array.isArray(savedData.data)) {
              this.tableData = savedData.data;
              console.log(`从本地缓存恢复了 ${this.tableData.length} 条物料分类数据`);
              uni.showToast({
                title: '已从本地缓存恢复物料分类数据，请检查是否完整',
								icon: 'none'
							});
						}
					}
				} catch (error) {
					console.error('从本地缓存恢复物料分类数据失败:', error);
					uni.showToast({
						title: '本地物料分类数据损坏或无法解析',
						icon: 'none'
					});
				}
			},
      showConflictDialog(validation) {
                let content = '';
                
                if (validation.warnings.length > 0) {
                    content += '存在以下警告，导入时将自动处理:\n';
                    content += validation.warnings.slice(0, 3).join('\n');
                    if (validation.warnings.length > 3) {
                        content += `\n...还有 ${validation.warnings.length - 3} 条警告未显示`;
                    }
                    content += '\n\n';
                }
				
				if (validation.duplicates.length > 0) {
					content += `检测到 ${validation.duplicates.length} 条编码重复的物料，将以导入数据为准覆盖云端数据\n`;
				}
				
				content += '请确认是否继续按上述规则导入数据。';
				
					uni.showModal({
						title: '导入数据存在冲突',
						content: content,
						showCancel: true,
						cancelText: '取消',
						confirmText: '继续导入',
						success: (res) => {
							if (res && res.confirm) {
								this.forceImportData(validation.validData, validation.warnings);
							}
						}
					});
			},
			
            async forceImportData(validData, warnings) {
                try {
                    uni.showLoading({
                        title: '正在强制导入数据...'
                    });
                    
                    const revalidation = await this.validateImportData(validData, true);
                    
                    this.tableData = revalidation.validData;
                    uni.hideLoading();
                    
                    let message = `已成功导入 ${revalidation.validData.length} 条物料分类；`;
                    if (warnings.length > 0) {
                        message += `同时存在 ${warnings.length} 条警告，请检查表格内容。`;
                    }
                    
                    uni.showToast({
                        title: message,
                        icon: 'success'
                    });
                } catch (error) {
                    console.error('强制导入数据时出错:', error);
                    uni.hideLoading();
                    uni.showToast({
                        title: '强制导入数据失败',
                        icon: 'none'
                    });
                }
            }
		}
	}
</script>

<style>
	.container {
		background: #ffffff;
		padding: 0;
	}
	
	.header {
		background: #2c3e50;
		padding: 40rpx 30rpx 30rpx;
		text-align: center;
	}
	
	.title {
		color: #ffffff;
		font-size: 48rpx;
		font-weight: bold;
	}
	
	.content {
		padding: 30rpx;
	}
	
	.toolbar {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		margin-bottom: 30rpx;
	}
	.btn { margin-right: 20rpx; margin-bottom: 20rpx; }
 
	
	.btn {
		padding: 16rpx 21rpx;
		border-radius: 8rpx;
		border: none;
		font-size: 28rpx;
		color: #ffffff;
		transition: all 0.3s ease;
	}
	
	.btn-edit {
		background: #3498db;
	}
	
	
	.btn-delete {
		background: #ff0000;
	}
	
	
	
	.btn-template {
		background: #9b59b6;
	}
	
	
	.btn-import {
		background: #f39c12;
	}
	
	
	.btn-save {
		background: #27ae60;
	}
	
	
	.table-container {
		border: 2rpx solid #ddd;
		border-radius: 8rpx;
		overflow: hidden;
		background: #ffffff;
		box-shadow: 0 4rpx 8rpx rgba(0, 0, 0, 0.1);
	}
	
	
	/* 自定义滚动条样式 */
	
	.table-container::-webkit-scrollbar-corner {
		background: #f1f1f1;
	}
	
	.table {
		width: 100%;
		min-width: 640rpx;
	}
	
	.table-header {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		background: #f8f9fa;
		border-bottom: 2rpx solid #ddd;
		font-weight: bold;
	}
	
	.table-row {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		border-bottom: 1rpx solid #eee;
		transition: background-color 0.2s ease;
	}
	.table-row:nth-child(odd) {
		background-color: #ffffff;
	}
	.table-row:nth-child(even) {
		background-color: #f2f2f2;
	}
	.table-row:hover {
		background-color: #cce5ff;
	}
	.table-row.row-selected {
		background-color: #cce5ff;
	}
	/* 缁夊娅庢稉宥嗘暜閹镐胶娈戞导顏嗚 */
	
	.col-code { width: 120rpx; min-width: 120rpx; }
	.col-name { width: 200rpx; min-width: 200rpx; }
	.col-spec { width: 200rpx; min-width: 200rpx; }
	.col-unit { width: 120rpx; min-width: 120rpx; }
	
	.table-header.editing .table-cell.checkbox-cell,
	.table-row.editing .table-cell.checkbox-cell { width: 80rpx; min-width: 80rpx; }
	
	.table-cell {
		padding: 12rpx 10rpx;
		border-right: 1rpx solid #eee;
		display: flex;
		align-items: center;
		min-height: 40rpx;
		font-size: 22rpx;
		color: #333;
	}
	
	
	.checkbox-cell {
		justify-content: center;
		padding: 10rpx;
	}
	
	.cell-input {
		width: 100%;
		border: 1rpx solid #ddd;
		border-radius: 4rpx;
		padding: 10rpx;
		font-size: 24rpx;
		background: #ffffff;
	}
	
	
	.add-row {
		background: #f8f9fa;
		transition: background-color 0.2s ease;
	}
	
	
	.add-cell {
		justify-content: center;
		border-right: none !important;
	}
	.add-row .add-cell { flex: 0 0 100%; }
	
	.add-text {
		color: #3498db;
		font-size: 28rpx;
		font-weight: bold;
	}
</style>
