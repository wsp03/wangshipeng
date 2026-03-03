<template>
  <div :class="['form-field', `field-${field.type}`, { 'is-required': field.required }]">
    <!-- Field Label -->
    <div v-if="fieldLabel" class="field-label">
      <span class="label-text">{{ fieldLabel }}</span>
      <el-tooltip v-if="field.hint" :content="field.hint" placement="top">
        <el-icon class="label-hint-icon"><QuestionFilled /></el-icon>
      </el-tooltip>
    </div>

    <!-- Field Input -->
    <div class="field-input">
      <!-- Text Input -->
      <el-input
        v-if="field.type === 'input'"
        :model-value="modelValue"
        :placeholder="field.placeholder"
        clearable
        @update:model-value="$emit('update:modelValue', $event)"
      />

      <!-- Textarea -->
      <el-input
        v-else-if="field.type === 'textarea'"
        :model-value="modelValue"
        type="textarea"
        :rows="field.rows || 3"
        :placeholder="field.placeholder"
        @update:model-value="$emit('update:modelValue', $event)"
      />

      <!-- Number Input -->
      <el-input-number
        v-else-if="field.type === 'number'"
        :model-value="modelValue"
        :min="field.min"
        :max="field.max"
        :step="field.step || 1"
        controls-position="right"
        @update:model-value="$emit('update:modelValue', $event)"
      />

      <!-- Switch -->
      <el-switch
        v-else-if="field.type === 'switch'"
        :model-value="modelValue"
        @update:model-value="$emit('update:modelValue', $event)"
      />

      <!-- Select -->
      <el-select
        v-else-if="field.type === 'select'"
        :model-value="modelValue ?? field.default"
        :placeholder="field.placeholder || '请选择'"
        @update:model-value="$emit('update:modelValue', $event)"
      >
        <el-option
          v-for="option in field.options"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
      </el-select>

      <!-- Color Picker -->
      <el-color-picker
        v-else-if="field.type === 'color'"
        :model-value="modelValue"
        show-alpha
        @update:model-value="$emit('update:modelValue', $event)"
      />

      <!-- Image URL Input with Preview -->
      <div v-else-if="field.type === 'image'" class="image-url-input">
        <el-input
          :model-value="modelValue"
          placeholder="请输入图片URL"
          clearable
          @update:model-value="$emit('update:modelValue', $event)"
        >
          <template #append>
            <el-button :icon="Picture" @click="showImagePreview = true">预览</el-button>
          </template>
        </el-input>
        <el-image
          v-if="modelValue && isValidImageUrl(modelValue)"
          :src="modelValue"
          fit="cover"
          class="image-thumbnail"
          :preview-src-list="[modelValue]"
          :initial-index="0"
        />
      </div>

      <!-- Array Field (for social links, etc.) -->
      <div v-else-if="field.type === 'array'" class="array-field">
        <div
          v-for="(item, index) in (Array.isArray(modelValue) ? modelValue : [])"
          :key="index"
          class="array-item"
        >
          <div class="array-item-header">
            <span class="array-item-index">{{ index + 1 }}</span>
            <el-button
              type="danger"
              size="small"
              :icon="Delete"
              circle
              @click="removeArrayItem(index)"
            />
          </div>

          <!-- Structured array item (object) -->
          <div v-if="field.itemFields" class="array-item-fields">
            <div
              v-for="subField in field.itemFields"
              :key="subField.key"
              class="array-item-field"
            >
              <span class="sub-field-label">{{ subField.label }}</span>
              <el-input
                :model-value="item?.[subField.key]"
                :placeholder="subField.placeholder"
                @update:model-value="updateArrayItem(index, subField.key, $event)"
              />
            </div>
          </div>

          <!-- Simple text array item -->
          <el-input
            v-else
            :model-value="item"
            placeholder="请输入内容"
            @update:model-value="updateArrayItem(index, null, $event)"
          />
        </div>

        <el-button
          type="primary"
          :icon="Plus"
          class="add-array-item-btn"
          @click="addArrayItem"
        >
          添加项目
        </el-button>
      </div>

      <!-- Object Field (key-value pairs) -->
      <div v-else-if="field.type === 'object'" class="object-field">
        <div
          v-for="(value, key) in (modelValue || {})"
          :key="key"
          class="object-item"
        >
          <el-input
            :model-value="key"
            placeholder="键名"
            class="object-key"
            disabled
          />
          <el-input
            :model-value="value"
            placeholder="值"
            @update:model-value="updateObjectValue(key, $event)"
          />
          <el-button
            type="danger"
            :icon="Delete"
            circle
            size="small"
            @click="removeObjectKey(key)"
          />
        </div>
        <el-button
          type="primary"
          :icon="Plus"
          class="add-object-item-btn"
          @click="addObjectItem"
        >
          添加配置项
        </el-button>
      </div>
    </div>

    <!-- Field Hint -->
    <div v-if="field.hint" class="field-hint">
      <FormHint type="info" :text="field.hint" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { QuestionFilled, Picture, Delete, Plus } from '@element-plus/icons-vue'
import FormHint from './FormHint.vue'

const props = defineProps({
  field: {
    type: Object,
    required: true
  },
  modelValue: {
    type: [String, Number, Boolean, Array, Object],
    default: undefined
  }
})

const emit = defineEmits(['update:modelValue'])

const showImagePreview = ref(false)

// Computed field label
const fieldLabel = computed(() => {
  // For nested fields, the label might be in the field object
  // For top-level fields, extract from key
  if (props.field.label) {
    return props.field.label
  }
  // Extract label from key (e.g., 'homepage.paginatePCSize' -> 'PC端每页数量')
  return props.field.key?.split('.').pop()
})

// Check if URL is valid image
const isValidImageUrl = (url) => {
  if (!url || typeof url !== 'string') return false
  try {
    const urlObj = new URL(url)
    return /\.(jpg|jpeg|png|gif|webp|svg|avif)(\?.*)?$/i.test(urlObj.pathname)
  } catch {
    return false
  }
}

// Array operations
const addArrayItem = () => {
  const current = Array.isArray(props.modelValue) ? [...props.modelValue] : []

  if (props.field.itemFields) {
    // Structured array item
    const newItem = {}
    props.field.itemFields.forEach(f => {
      newItem[f.key] = f.default || ''
    })
    current.push(newItem)
  } else {
    // Simple text array item
    current.push('')
  }

  emit('update:modelValue', current)
}

const removeArrayItem = (index) => {
  const current = Array.isArray(props.modelValue) ? [...props.modelValue] : []
  current.splice(index, 1)
  emit('update:modelValue', current)
}

const updateArrayItem = (index, subKey, value) => {
  const current = Array.isArray(props.modelValue) ? [...props.modelValue] : []

  if (subKey) {
    // Update nested property in object array item
    current[index] = {
      ...current[index],
      [subKey]: value
    }
  } else {
    // Update simple text array item
    current[index] = value
  }

  emit('update:modelValue', current)
}

// Object operations
const addObjectItem = () => {
  const current = { ...props.modelValue }
  const newKey = `newKey_${Object.keys(current).length + 1}`
  current[newKey] = ''
  emit('update:modelValue', current)
}

const removeObjectKey = (key) => {
  const current = { ...props.modelValue }
  delete current[key]
  emit('update:modelValue', current)
}

const updateObjectValue = (key, value) => {
  const current = { ...props.modelValue }
  current[key] = value
  emit('update:modelValue', current)
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables.scss' as *;
@use '@/assets/styles/form-system.scss' as *;

.form-field {
  display: flex;
  flex-direction: column;
  gap: $spacing-2;

  &.is-required {
    .label-text::after {
      content: ' *';
      color: $error;
    }
  }

  &.field-switch {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;

    .field-label {
      margin-bottom: 0;
    }

    .field-input {
      margin-bottom: 0;
    }
  }

  &.field-color {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;

    .field-label {
      margin-bottom: 0;
    }
  }
}

.field-label {
  display: flex;
  align-items: center;
  gap: $spacing-2;
  margin-bottom: $spacing-1;

  .label-text {
    font-size: $text-sm;
    font-weight: $form-label-font-weight;
    color: $form-label-color;
  }

  .label-hint-icon {
    font-size: 14px;
    color: $text-muted;
    cursor: help;
    transition: color $transition-fast $ease-out;

    &:hover {
      color: $primary;
    }
  }
}

.field-input {
  :deep(.el-input__inner),
  :deep(.el-textarea__inner),
  :deep(.el-select .el-input__inner) {
    min-height: $form-field-min-height;
  }

  :deep(.el-input-number) {
    width: 100%;
  }

  :deep(.el-select) {
    width: 100%;
  }
}

.field-hint {
  margin-top: $spacing-1;
}

// Image URL Input
.image-url-input {
  display: flex;
  flex-direction: column;
  gap: $spacing-3;

  .image-thumbnail {
    width: $image-preview-size;
    height: $image-preview-size;
    border-radius: $image-preview-radius;
    overflow: hidden;
    border: 1px solid $border-light;
    cursor: pointer;
  }
}

// Array Field
.array-field {
  display: flex;
  flex-direction: column;
  gap: $spacing-3;

  .array-item {
    padding: $spacing-4;
    background: $bg-secondary;
    border-radius: $radius-lg;
    border: 1px solid $border-light;

    &-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: $spacing-3;
    }

    &-index {
      font-size: $text-sm;
      font-weight: $font-medium;
      color: $text-secondary;
    }

    &-fields {
      display: flex;
      flex-direction: column;
      gap: $spacing-2;
    }

    &-field {
      display: flex;
      flex-direction: column;
      gap: $spacing-1;

      .sub-field-label {
        font-size: $text-xs;
        color: $text-muted;
      }
    }
  }

  .add-array-item-btn {
    width: 100%;
  }
}

// Object Field
.object-field {
  display: flex;
  flex-direction: column;
  gap: $spacing-3;

  .object-item {
    display: flex;
    gap: $spacing-2;
    align-items: center;

    .object-key {
      flex: 1;
      max-width: 200px;
    }

    :deep(.el-input:not(.object-key)) {
      flex: 2;
    }
  }

  .add-object-item-btn {
    width: 100%;
  }
}
</style>
