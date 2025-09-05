<template>
  <el-form
    ref="formRef"
    :model="formData"
    :rules="formRules"
    :label-width="labelWidth"
    :class="formClass"
    v-bind="$attrs"
  >
    <template v-for="field in fields" :key="field.prop">
      <el-form-item
        :label="field.label"
        :prop="field.prop"
        :error="errors[field.prop]"
        v-if="!field.hidden"
      >
        <!-- Input thường -->
        <el-input
          v-if="field.type === 'input' || field.type === 'number'"
          v-model="formData[field.prop]"
          :type="field.type === 'number' ? 'number' : 'text'"
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          :maxlength="field.maxlength"
          :show-word-limit="field.showWordLimit"
          @input="handleFieldChange(field.prop, $event)"
          @blur="handleFieldBlur(field.prop, $event)"
          v-bind="field.attrs"
        >
          <!-- Custom suffix cho validation -->
          <template #suffix v-if="field.validation">
            <el-icon v-if="field.validation.checking" class="is-loading">
              <Loading />
            </el-icon>
            <el-icon
              v-else-if="field.validation.isValid === true"
              class="text-green-500"
            >
              <Check />
            </el-icon>
            <el-icon
              v-else-if="field.validation.isValid === false"
              class="text-red-500"
            >
              <Close />
            </el-icon>
          </template>
        </el-input>

        <!-- Textarea -->
        <el-input
          v-else-if="field.type === 'textarea'"
          type="textarea"
          v-model="formData[field.prop]"
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          :maxlength="field.maxlength"
          :show-word-limit="field.showWordLimit"
          :rows="field.rows || 3"
          @input="handleFieldChange(field.prop, $event)"
          @blur="handleFieldBlur(field.prop, $event)"
          v-bind="field.attrs"
        />

        <!-- Select -->
        <el-select
          v-else-if="field.type === 'select'"
          v-model="formData[field.prop]"
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          :multiple="field.multiple"
          :filterable="field.filterable"
          @change="handleFieldChange(field.prop, $event)"
          v-bind="field.attrs"
        >
          <el-option
            v-for="option in field.options"
            :key="option.value"
            :label="option.label"
            :value="option.value"
            :disabled="option.disabled"
          />
        </el-select>

        <!-- Date picker -->
        <el-date-picker
          v-else-if="field.type === 'date'"
          v-model="formData[field.prop]"
          :type="field.dateType || 'date'"
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          @change="handleFieldChange(field.prop, $event)"
          v-bind="field.attrs"
        />

        <!-- Upload -->
        <el-upload
          v-else-if="field.type === 'upload'"
          :file-list="props.fileLists[field.prop] || []"
          :auto-upload="false"
          :on-change="
            (file, files) => handleFileChange(field.prop, file, files)
          "
          :on-remove="
            field.disabled
              ? () => false
              : (file, files) => handleFileChange(field.prop, file, files)
          "
          :list-type="field.listType || 'text'"
          :accept="field.accept"
          :multiple="field.multiple"
          :disabled="field.disabled"
          v-bind="field.attrs"
        >
          <!-- Ẩn nút chọn file nếu disable -->
          <template v-if="!field.disabled">
            <el-button size="small" type="primary">
              {{ field.buttonText || "Chọn file" }}
            </el-button>
          </template>
        </el-upload>

        <!-- Custom slot cho field đặc biệt -->
        <slot
          v-else-if="field.type === 'custom'"
          :name="field.slotName || field.prop"
          :field="field"
          :value="formData[field.prop]"
          :onChange="(value) => handleFieldChange(field.prop, value)"
        />

        <!-- Hiển thị message validation -->
        <!-- <div
          v-if="field.validation && field.validation.message"
          :class="field.validation.isValid ? 'text-green-500' : 'text-red-500'"
          class="text-sm mt-1"
        >
          {{ field.validation.message }}
        </div> -->
      </el-form-item>
    </template>

    <!-- Actions slot -->
    <el-form-item v-if="showActions">
      <slot name="actions" :onSubmit="handleSubmit" :onCancel="handleCancel">
        <el-button
          type="primary"
          @click="handleSubmit"
          :loading="submitLoading"
          :disabled="
            props.canSubmit !== undefined ? !props.canSubmit : !canSubmit
          "
        >
          {{ submitText }}
        </el-button>
        <el-button @click="handleCancel">
          {{ cancelText }}
        </el-button>
      </slot>
    </el-form-item>
  </el-form>
</template>

<script setup>
import {
  reactive,
  ref,
  computed,
  watch,
  defineProps,
  defineEmits,
  defineExpose,
} from "vue";
import { Loading, Check, Close } from "@element-plus/icons-vue";

// Props
const props = defineProps({
  mode: {
    type: String,
    default: "add",
  },
  id: {
    type: Number,
    default: null,
  },
  // Cấu hình các field
  fields: {
    type: Array,
    required: true,
    default: () => [],
  },
  // Dữ liệu form
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  // Rules validation
  rules: {
    type: Object,
    default: () => ({}),
  },
  // Label width
  labelWidth: {
    type: String,
    default: "120px",
  },
  // CSS class cho form
  formClass: {
    type: String,
    default: "base-form",
  },
  // Hiển thị actions
  showActions: {
    type: Boolean,
    default: true,
  },
  // Text cho buttons
  submitText: {
    type: String,
    default: "Lưu",
  },
  cancelText: {
    type: String,
    default: "Hủy bỏ",
  },
  canSubmit: {
    type: Boolean,
    default: undefined, // undefined nghĩa là dùng computed nội bộ
  },
  // Loading state
  submitLoading: {
    type: Boolean,
    default: false,
  },
  // Custom validation
  customValidation: {
    type: Function,
    default: null,
  },
  fileLists: {
    type: Object, // key = propName, value = array fileList
    default: () => ({}),
  },
});

// Emits
const emit = defineEmits([
  "update:modelValue",
  "submit",
  "cancel",
  "field-change",
  "field-blur",
]);

// Refs
const formRef = ref(null);
const formData = reactive({});
const errors = ref({});
const uploadFiles = reactive({});

// Computed rules từ fields và props.rules
const formRules = computed(() => {
  const rules = { ...props.rules };

  props.fields.forEach((field) => {
    if (field.rules) {
      rules[field.prop] = field.rules;
    }
  });

  return rules;
});

// Computed để kiểm tra có thể submit không
const canSubmit = computed(() => {
  if (props.submitLoading) return false;

  // Kiểm tra các field required
  const hasRequiredData = props.fields.every((field) => {
    if (field.required === false) return true;
    return formData[field.prop] !== undefined && formData[field.prop] !== "";
  });

  // Kiểm tra validation đặc biệt
  const hasValidCustomFields = props.fields.every((field) => {
    if (field.validation) {
      return field.validation.isValid === true && !field.validation.checking;
    }
    return true;
  });
  return hasRequiredData && hasValidCustomFields;
});

// Watch modelValue để sync data
watch(
  () => props.modelValue,
  (newValue) => {
    Object.assign(formData, newValue);
  },
  { immediate: true, deep: true }
);

// Watch formData để emit update
watch(
  formData,
  (newValue) => {
    emit("update:modelValue", { ...newValue });
  },
  { deep: true }
);

// Khởi tạo form data và upload files
const initializeForm = () => {
  props.fields.forEach((field) => {
    if (!(field.prop in formData)) {
      formData[field.prop] = field.defaultValue || "";
    }

    if (field.type === "upload") {
      uploadFiles[field.prop] = [];
    }
  });
};

// Xử lý thay đổi field
const handleFieldChange = (prop, value) => {
  formData[prop] = value;
  clearFieldError(prop);

  // Tìm field config
  const field = props.fields.find((f) => f.prop === prop);

  // Gọi custom handler nếu có
  if (field && field.onChange) {
    field.onChange(value, formData);
  }

  emit("field-change", prop, value, formData);
};

// Xử lý blur field
const handleFieldBlur = (prop, event) => {
  const field = props.fields.find((f) => f.prop === prop);

  if (field && field.onBlur) {
    field.onBlur(event.target.value, formData);
  }

  emit("field-blur", prop, event.target.value, formData);
};

// Xử lý file change
const handleFileChange = (prop, file, files) => {
  uploadFiles[prop] = files;

  const field = props.fields.find((f) => f.prop === prop);
  if (field && field.onFileChange) {
    field.onFileChange(file, files);
  }

  emit("field-change", prop, files, formData);
};

// Xóa lỗi field
const clearFieldError = (field) => {
  if (errors.value[field]) {
    delete errors.value[field];
  }
};

// Set errors từ bên ngoài
const setErrors = (newErrors) => {
  errors.value = { ...newErrors };
};

// Validate form
const validateForm = async () => {
  try {
    await formRef.value.validate();

    // Custom validation
    if (props.customValidation) {
      const customResult = await props.customValidation(formData);
      if (!customResult.valid) {
        if (customResult.errors) {
          setErrors(customResult.errors);
        }
        return false;
      }
    }

    return true;
  } catch (error) {
    console.log("Validation failed:", error);
    return false;
  }
};

// Submit form
const handleSubmit = async () => {
  if (!(await validateForm())) {
    return;
  }

  // Prepare submit data
  const submitData = { ...formData };

  // Thêm files vào submit data
  Object.keys(uploadFiles).forEach((prop) => {
    if (uploadFiles[prop] && uploadFiles[prop].length > 0) {
      submitData[`${prop}_files`] = uploadFiles[prop];
    }
  });

  emit("submit", submitData);
};

// Cancel form
const handleCancel = () => {
  emit("cancel");
};

// Reset form
const resetForm = () => {
  formRef.value?.resetFields();
  errors.value = {};
  props.fields.forEach((field) => {
    if (field.type === "upload") {
      uploadFiles[field.prop] = [];
    }
  });
};

// Expose methods
defineExpose({
  validate: validateForm,
  resetForm,
  setErrors,
  clearFieldError,
  formRef,
  formData,
  uploadFiles,
});

// Initialize form khi component mounted
initializeForm();
</script>

<style scoped>
.base-form {
  max-width: 800px;
}

.text-green-500 {
  color: #10b981;
}

.text-red-500 {
  color: #ef4444;
}

.text-sm {
  font-size: 0.875rem;
}

.mt-1 {
  margin-top: 0.25rem;
}

.is-loading {
  animation: rotating 2s linear infinite;
}

@keyframes rotating {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
