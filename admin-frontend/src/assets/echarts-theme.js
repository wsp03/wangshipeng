/**
 * Hugo Teek Admin - ECharts Theme
 * Based on UI/UX Pro Max Design System
 */

export const hugoTeekTheme = {
  // 配色方案
  color: [
    '#2563EB', // primary
    '#F97316', // accent
    '#10B981', // success
    '#F59E0B', // warning
    '#3B82F6', // primary-light
    '#64748B', // slate-500
    '#8B5CF6', // purple
    '#EC4899', // pink
    '#14B8A6', // teal
    '#F43F5E', // rose
  ],

  // 背景色
  backgroundColor: 'transparent',

  // 全局文本样式
  textStyle: {
    fontFamily: 'Fira Sans, -apple-system, BlinkMacSystemFont, sans-serif',
    fontSize: 14,
    color: '#1E293B', // text-primary
  },

  // 标题样式
  title: {
    textStyle: {
      color: '#1E293B',
      fontSize: 18,
      fontWeight: 600,
    },
    subtextStyle: {
      color: '#64748B',
      fontSize: 14,
    },
  },

  // 折线图
  line: {
    smooth: true,
    symbol: 'circle',
    symbolSize: 6,
    lineStyle: {
      width: 3,
    },
    itemStyle: {
      borderWidth: 2,
      borderColor: '#fff',
    },
    emphasis: {
      scale: true,
      scaleSize: 10,
    },
  },

  // 柱状图
  bar: {
    barMaxWidth: 40,
    itemStyle: {
      borderRadius: [8, 8, 0, 0],
    },
    emphasis: {
      itemStyle: {
        shadowBlur: 10,
        shadowColor: 'rgba(0, 0, 0, 0.1)',
      },
    },
  },

  // 饼图
  pie: {
    radius: ['40%', '70%'], // 环形图
    itemStyle: {
      borderRadius: 8,
      borderColor: '#fff',
      borderWidth: 2,
    },
    label: {
      color: '#1E293B',
      fontSize: 12,
      fontWeight: 500,
    },
    labelLine: {
      lineStyle: {
        color: '#CBD5E1',
      },
    },
    emphasis: {
      itemStyle: {
        shadowBlur: 20,
        shadowOffsetX: 0,
        shadowColor: 'rgba(37, 99, 235, 0.15)',
      },
      label: {
        fontSize: 14,
        fontWeight: 600,
      },
    },
  },

  // 散点图
  scatter: {
    symbol: 'circle',
    symbolSize: 10,
    itemStyle: {
      borderWidth: 2,
      borderColor: '#fff',
      opacity: 0.8,
    },
    emphasis: {
      scale: true,
      scaleSize: 14,
      itemStyle: {
        opacity: 1,
      },
    },
  },

  // 雷达图
  radar: {
    axisLine: {
      lineStyle: {
        color: '#CBD5E1',
      },
    },
    splitLine: {
      lineStyle: {
        color: '#E2E8F0',
      },
    },
    splitArea: {
      areaStyle: {
        color: ['rgba(255,255,255,0)', 'rgba(241,245,249,0.5)'],
      },
    },
    axisLabel: {
      color: '#64748B',
      fontSize: 12,
    },
  },

  // 地图
  map: {
    itemStyle: {
      areaColor: '#F1F5F9',
      borderColor: '#CBD5E1',
      borderWidth: 1,
    },
    label: {
      color: '#1E293B',
      fontSize: 12,
    },
    emphasis: {
      itemStyle: {
        areaColor: '#3B82F6',
        borderColor: '#2563EB',
      },
      label: {
        color: '#FFFFFF',
      },
    },
  },

  // 坐标轴
  categoryAxis: {
    axisLine: {
      show: true,
      lineStyle: {
        color: '#E2E8F0',
        width: 1,
      },
    },
    axisTick: {
      show: false,
    },
    axisLabel: {
      color: '#64748B',
      fontSize: 12,
      margin: 12,
    },
    splitLine: {
      show: false,
      lineStyle: {
        color: '#F1F5F9',
      },
    },
  },

  valueAxis: {
    axisLine: {
      show: false,
    },
    axisTick: {
      show: false,
    },
    axisLabel: {
      color: '#64748B',
      fontSize: 12,
      margin: 12,
    },
    splitLine: {
      show: true,
      lineStyle: {
        color: '#F1F5F9',
        type: 'dashed',
      },
    },
  },

  // 时间轴
  timeAxis: {
    axisLine: {
      lineStyle: {
        color: '#E2E8F0',
      },
    },
    axisTick: {
      show: false,
    },
    axisLabel: {
      color: '#64748B',
      fontSize: 12,
    },
    splitLine: {
      show: false,
    },
  },

  // 工具箱
  toolbox: {
    iconStyle: {
      borderColor: '#64748B',
    },
    emphasis: {
      iconStyle: {
        borderColor: '#2563EB',
      },
    },
  },

  // 图例
  legend: {
    textStyle: {
      color: '#1E293B',
      fontSize: 14,
    },
    itemWidth: 14,
    itemHeight: 14,
    itemGap: 16,
    icon: 'roundRect',
  },

  // 提示框
  tooltip: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    textStyle: {
      color: '#1E293B',
      fontSize: 13,
    },
    extraCssText: 'border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1); padding: 12px;',
  },

  // 时间轴组件
  timeline: {
    lineStyle: {
      color: '#CBD5E1',
      width: 2,
    },
    itemStyle: {
      color: '#CBD5E1',
      borderWidth: 1,
    },
    controlStyle: {
      color: '#2563EB',
      borderColor: '#2563EB',
      borderWidth: 1,
    },
    checkpointStyle: {
      color: '#2563EB',
      borderColor: '#FFFFFF',
    },
    label: {
      color: '#64748B',
    },
    emphasis: {
      itemStyle: {
        color: '#2563EB',
      },
      controlStyle: {
        color: '#2563EB',
        borderColor: '#2563EB',
      },
      label: {
        color: '#1E293B',
      },
    },
  },

  // 视觉映射组件
  visualMap: {
    textStyle: {
      color: '#1E293B',
      fontSize: 12,
    },
    inRange: {
      color: ['#E0E7FF', '#C7D2FE', '#A5B4FC', '#818CF8', '#6366F1', '#4F46E5', '#4338CA'],
    },
  },

  // 数据区域缩放组件
  dataZoom: {
    backgroundColor: 'rgba(241, 245, 249, 0.5)',
    dataBackgroundColor: 'rgba(203, 213, 225, 0.3)',
    fillerColor: 'rgba(37, 99, 235, 0.15)',
    handleColor: '#2563EB',
    handleSize: '100%',
    textStyle: {
      color: '#64748B',
    },
  },

  // Markdown 组件
  markPoint: {
    label: {
      color: '#FFFFFF',
    },
    emphasis: {
      label: {
        color: '#FFFFFF',
      },
    },
  },
};

// 注册主题的辅助函数
export function registerHugoTeekTheme(echarts) {
  if (echarts && echarts.registerTheme) {
    echarts.registerTheme('hugo-teek', hugoTeekTheme);
  }
}

export default hugoTeekTheme;
