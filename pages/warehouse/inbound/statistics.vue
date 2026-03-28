<template>
  <view class="page">
    <view class="header">
      <view class="header-top">
        <text class="title">{{ currentChart.title }}</text>
        <picker
          class="year-picker"
          :range="yearOptions"
          :value="yearIndex"
          @change="onYearChange"
        >
          <view class="year-picker-text">
            <text>{{ yearOptions[yearIndex] }} 年</text>
            <text class="year-picker-arrow">▼</text>
          </view>
        </picker>
      </view>
    </view>
    <view class="chart-tabs">
      <view
        v-for="(item, index) in chartTypes"
        :key="item.key"
        class="chart-tab"
        :class="{ 'chart-tab-active': index === currentTypeIndex }"
        @click="onChartTypeChange(index)"
      >
        <text class="chart-tab-text">{{ item.tabLabel }}</text>
      </view>
    </view>
    <view class="legend">
      <view
        v-for="item in cables"
        :key="item.code"
        class="legend-item"
      >
        <view
          class="legend-color"
          :style="{ backgroundColor: item.color }"
        ></view>
        <text class="legend-label">{{ item.code }} {{ item.name }}</text>
      </view>
    </view>
    <view class="chart-container">
      <view v-if="loading" class="loading">
        <text class="loading-text">正在加载数据...</text>
      </view>
      <view v-else class="chart">
        <view v-if="maxQuantity === 0" class="empty">
          <text class="empty-text">暂无光缆入库数据</text>
        </view>
        <view v-else class="chart-main">
          <view class="y-axis">
            <view class="y-axis-labels">
              <text
                v-for="tick in yTicks"
                :key="tick"
                class="y-tick"
              >
                {{ tick }}
              </text>
            </view>
          </view>
          <text class="y-axis-unit">{{ unitLabel }}</text>
          <scroll-view
            class="chart-scroll"
            scroll-x="true"
            show-scrollbar="false"
          >
            <view class="chart-scroll-inner">
              <view class="chart-x-axis"></view>
              <view class="chart-content">
                <view
                v-for="(month, index) in months"
                :key="month"
                class="chart-group"
                :style="{
                  width: monthWidth + 'px',
                  marginRight: index === months.length - 1 ? '0px' : monthGap + 'px'
                }"
                >
                <view class="bars">
                  <view
                    v-for="cable in cables"
                    :key="cable.code"
                    class="bar-wrapper"
                  >
                    <text
                      v-if="getQuantity(index, cable.code) > 0"
                      class="bar-value"
                    >
                      {{ getQuantity(index, cable.code) }}
                    </text>
                    <view
                      class="bar"
                      :style="getBarStyle(index, cable)"
                      @click="handleBarTap(index, cable)"
                    ></view>
                  </view>
                </view>
                  <text class="group-label">{{ month }}</text>
                </view>
              </view>
            </view>
          </scroll-view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    const now = new Date();
    const currentYear = now.getFullYear();
    const yearOptions = [];
    for (let i = -2; i <= 1; i++) {
      yearOptions.push(String(currentYear + i));
    }
    const yearIndex = yearOptions.indexOf(String(currentYear));
    const chartTypes = [
      {
        key: 'cable',
        title: '光缆入库统计图',
        tabLabel: '光缆',
        action: 'stats_cable_monthly',
        unit: '米',
        yStep: 3000,
        minBase: 15000,
        barWidth: 25,
        monthWidth: 150,
        monthGap: 25,
        cables: [
          { code: 'GL001', color: '#4a6cf7', name: '12芯光缆' },
          { code: 'GL002', color: '#1cc88a', name: '24芯光缆' },
          { code: 'GL003', color: '#f6c23e', name: '48芯光缆' },
          { code: 'GL004', color: '#e74a3b', name: '96芯光缆' },
          { code: 'GL005', color: '#36b9cc', name: '144芯光缆' }
        ]
      },
      {
        key: 'gjx',
        title: '光交箱入库统计图',
        tabLabel: '光交箱',
        action: 'stats_gjx_monthly',
        unit: '座',
        yStep: 1,
        minBase: 0,
        barWidth: 25,
        monthWidth: 150,
        monthGap: 25,
        cables: [
          { code: 'GJX002', color: '#4a6cf7', name: '144光交' },
          { code: 'GJX003', color: '#1cc88a', name: '288光交' },
          { code: 'GJX004', color: '#f6c23e', name: '576光交' }
        ]
      },
      {
        key: 'splitter',
        title: '分光器入库统计图',
        tabLabel: '分光器',
        action: 'stats_splitter_monthly',
        unit: '座',
        yStep: 20,
        minBase: 0,
        barWidth: 20,
        monthWidth: 150,
        monthGap: 40,
        cables: [
          { code: 'GFLQ001', color: '#4a6cf7', name: '1:2分光器' },
          { code: 'GFLQ002', color: '#1cc88a', name: '1:4分光器' },
          { code: 'GFLQ003', color: '#f6c23e', name: '1:8分光器' },
          { code: 'GFLQ004', color: '#e74a3b', name: '1:16分光器' },
          { code: 'GFLQ005', color: '#36b9cc', name: '1:32分光器' },
          { code: 'GFLQ006', color: '#8e44ad', name: '1:64分光器' }
        ]
      },
      {
        key: 'fx',
        title: '分纤箱入库统计图',
        tabLabel: '分纤箱',
        action: 'stats_fx_monthly',
        unit: '套',
        yStep: 20,
        minBase: 0,
        barWidth: 25,
        monthWidth: 150,
        monthGap: 25,
        cables: [
          { code: 'GFX002', color: '#4a6cf7', name: '12芯分纤箱' },
          { code: 'GFX003', color: '#1cc88a', name: '24芯分纤箱' },
          { code: 'GFX004', color: '#f6c23e', name: '48芯分纤箱' }
        ]
      }
    ];
    return {
      year: currentYear,
      yearOptions,
      yearIndex: yearIndex >= 0 ? yearIndex : yearOptions.length - 1,
      months: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
      chartTypes,
      currentTypeIndex: 0,
      monthlyData: [],
      loading: false
    };
  },
  computed: {
    currentChart() {
      const list = this.chartTypes || [];
      const index = this.currentTypeIndex || 0;
      return list[index] || { cables: [], unit: '', yStep: 1, minBase: 0, barWidth: 25, title: '' };
    },
    cables() {
      return this.currentChart.cables || [];
    },
    unitLabel() {
      const unit = this.currentChart.unit || '';
      if (!unit) {
        return '数量';
      }
      return `数量（${unit}）`;
    },
    yStep() {
      return this.currentChart.yStep || 1;
    },
    currentBarWidth() {
      return this.currentChart.barWidth || 25;
    },
    monthWidth() {
      const v = this.currentChart.monthWidth;
      return v && v > 0 ? v : 150;
    },
    monthGap() {
      const v = this.currentChart.monthGap;
      return v && v > 0 ? v : 25;
    },
    maxQuantity() {
      const values = [];
      this.monthlyData.forEach(row => {
        this.cables.forEach(cable => {
          const raw = row && row[cable.code];
          const v = Number(raw || 0);
          if (!isNaN(v)) {
            values.push(v);
          }
        });
      });
      if (values.length === 0) {
        return 0;
      }
      return Math.max.apply(null, values);
    },
    yAxisMax() {
      const step = this.yStep;
      if (!step || step <= 0) {
        return this.maxQuantity || 1;
      }
      const minBase = this.currentChart.minBase || 0;
      const maxQ = this.maxQuantity || 0;
      let base = Math.ceil(maxQ / step) * step;
      if (base < step) {
        base = step;
      }
      if (minBase && base < minBase) {
        base = minBase;
      }
      return base;
    },
    yTicks() {
      const step = this.yStep;
      const max = this.yAxisMax;
      if (!step || step <= 0 || !max || max <= 0) {
        return [0];
      }
      const ticks = [];
      for (let v = max; v >= 0; v -= step) {
        ticks.push(v);
        if (ticks.length > 12) {
          break;
        }
      }
      if (ticks[ticks.length - 1] !== 0) {
        ticks.push(0);
      }
      return ticks;
    }
  },
  onLoad() {
    this.initMonthlyData();
    this.loadChartData();
  },
  async onPullDownRefresh() {
    try {
      await this.loadChartData();
    } catch (e) {
    } finally {
      if (typeof uni !== 'undefined' && uni && typeof uni.stopPullDownRefresh === 'function') {
        uni.stopPullDownRefresh();
      }
    }
  },
  methods: {
    onChartTypeChange(index) {
      if (index === this.currentTypeIndex) {
        return;
      }
      if (index < 0 || index >= this.chartTypes.length) {
        return;
      }
      this.currentTypeIndex = index;
      this.initMonthlyData();
      this.loadChartData();
    },
    onYearChange(e) {
      const raw = e && e.detail ? e.detail.value : 0;
      const index = typeof raw === 'number' ? raw : Number(raw);
      if (index < 0 || index >= this.yearOptions.length) {
        return;
      }
      this.yearIndex = index;
      const selectedYear = Number(this.yearOptions[index]);
      if (!isNaN(selectedYear)) {
        this.year = selectedYear;
        this.initMonthlyData();
        this.loadChartData();
      }
    },
    initMonthlyData() {
      this.monthlyData = this.months.map(() => {
        const row = {};
        this.cables.forEach(cable => {
          row[cable.code] = 0;
        });
        return row;
      });
    },
    async loadChartData() {
      this.loading = true;
      try {
        const res = await uniCloud.callFunction({
          name: 'inbound-order',
          data: {
            action: this.currentChart.action,
            data: {
              year: this.year
            }
          }
        });
        const result = res && res.result;
        if (result && result.code === 200 && result.data && Array.isArray(result.data.months)) {
          const rows = this.months.map(() => {
            const row = {};
            this.cables.forEach(cable => {
              row[cable.code] = 0;
            });
            return row;
          });
          result.data.months.forEach(item => {
            const index = Number(item.month) - 1;
            if (index < 0 || index >= rows.length) {
              return;
            }
            const values = Array.isArray(item.values) ? item.values : [];
            this.cables.forEach(cable => {
              const found = values.find(v => v.code === cable.code);
              const quantity = found ? Number(found.quantity || 0) : 0;
              rows[index][cable.code] = isNaN(quantity) ? 0 : quantity;
            });
          });
          this.monthlyData = rows;
        }
      } catch (e) {
        uni.showToast({
          title: '统计数据加载失败',
          icon: 'none'
        });
      } finally {
        this.loading = false;
      }
    },
    handleBarTap(monthIndex, cable) {
      const quantity = this.getQuantity(monthIndex, cable.code);
      if (quantity <= 0) {
        return;
      }
      const monthLabel = this.months[monthIndex] || '';
      uni.showToast({
        title: monthLabel + ' ' + (cable.name || cable.code) + ' ' + quantity + ' ' + (this.currentChart.unit || ''),
        icon: 'none'
      });
    },
    getQuantity(monthIndex, code) {
      const row = this.monthlyData[monthIndex];
      if (!row) {
        return 0;
      }
      const v = Number(row[code] || 0);
      if (isNaN(v)) {
        return 0;
      }
      if (v < 0) {
        return 0;
      }
      return v;
    },
    getBarStyle(monthIndex, cable) {
      const quantity = this.getQuantity(monthIndex, cable.code);
      const base = this.yAxisMax || 1;
      let ratio = 0;
      if (base > 0) {
        ratio = quantity / base;
      }
      if (ratio < 0) {
        ratio = 0;
      }
      if (ratio > 1) {
        ratio = 1;
      }
      const height = ratio * 100;
      return {
        height: height + '%',
        backgroundColor: cable.color
      };
    }
  }
};
</script>

<style>
  .page {
    min-height: 100vh;
    padding: 20px 16px;
    box-sizing: border-box;
    background-color: #f5f5f5;
  }

  .header {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: center;
    margin-bottom: 12px;
  }

  .header-top {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .title {
    font-size: 20px;
    font-weight: 600;
    color: #333333;
  }

  .year-picker {
    min-width: 90px;
    padding: 4px 8px;
    border-radius: 16px;
    background-color: #f0f2f5;
  }

  .year-picker-text {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    font-size: 12px;
    color: #555555;
    text-align: right;
  }

  .year-picker-arrow {
    margin-left: 4px;
    font-size: 10px;
    color: #888888;
  }

  .chart-tabs {
    display: flex;
    flex-direction: row;
    margin-top: 8px;
    margin-bottom: 8px;
  }

  .chart-tab {
    padding: 4px 10px;
    margin-right: 8px;
    border-radius: 12px;
    background-color: #f0f2f5;
  }

  .chart-tab-active {
    background-color: #4a6cf7;
  }

  .chart-tab-text {
    font-size: 12px;
    color: #555555;
  }

  .chart-tab-active .chart-tab-text {
    color: #ffffff;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    background-color: #ffffff;
    border-radius: 8px;
    padding: 8px 16px;
    margin-top: 8px;
    margin-bottom: 12px;
  }

  .legend-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-basis: calc((100% - 25px) / 2);
    margin-bottom: 8px;
  }

  .legend-color {
    width: 12px;
    height: 12px;
    border-radius: 2px;
    margin-right: 4px;
  }

  .legend-label {
    font-size: 12px;
    color: #555555;
  }

  .chart-container {
    display: flex;
    flex-direction: column;
    background-color: #ffffff;
    border-radius: 10px;
    padding: 12px 8px 16px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }

  .loading {
    display: flex;
    height: 260px;
    align-items: center;
    justify-content: center;
  }

  .loading-text {
    font-size: 14px;
    color: #666666;
  }

  .chart {
    display: flex;
    flex-direction: column;
  }

  .chart-main {
    display: flex;
    flex-direction: row;
    position: relative;
  }

  .y-axis {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    width: 44px;
    height: 200px;
    padding: 4px 4px 8px 0;
    border-right: 1px solid #cccccc;
  }

  .y-axis-labels {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 200px;
  }

  .y-tick {
    font-size: 10px;
    color: #999999;
  }

  .y-axis-unit {
    position: absolute;
    top: 0;
    left: 48px;
    font-size: 10px;
    color: #aaaaaa;
    z-index: 1;
  }

  .chart-scroll {
    flex: 1;
    width: 100%;
    margin-left: 8px;
  }

  .chart-scroll-inner {
    position: relative;
  }

  .chart-content {
    display: flex;
    flex-direction: row;
    align-items: flex-end;
    padding: 8px 12px 4px;
  }

  .chart-x-axis {
    position: absolute;
    left: -8px;
    right: 0;
    bottom: 24px;
    height: 1px;
    background-color: #cccccc;
  }

  .chart-group {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .bars {
    display: flex;
    flex-direction: row;
    align-items: flex-end;
    width: 100%;
    justify-content: space-between;
  }

  .bar-wrapper {
    display: flex;
    flex-direction: column;
    flex: 0 0 25px;
    height: 200px;
    align-items: center;
    justify-content: flex-end;
    padding: 0 2px;
  }

  .bar {
    display: flex;
    width: 25px;
    border-radius: 6px 6px 0 0;
    justify-content: flex-start;
    align-items: center;
    padding-top: 2px;
  }

  .bar-value {
    font-size: 5px;
    color: #333333;
    margin-bottom: 2px;
  }

  .group-label {
    margin-top: 6px;
    font-size: 12px;
    color: #666666;
  }

  .empty {
    display: flex;
    height: 260px;
    align-items: center;
    justify-content: center;
  }

  .empty-text {
    font-size: 14px;
    color: #999999;
  }
</style>
