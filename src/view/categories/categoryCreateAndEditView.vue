<template>
  <div class="p-4 my-form">
    <BaseForm
      ref="formRef"
      v-model="form"
      :fields="fields"
      :rules="rules"
      :file-lists="{ files: fileList }"
      :submit-loading="submitLoading"
      :submit-text="isEdit ? 'Cập nhật' : 'Thêm mới'"
      :can-submit="canSubmit"
      cancel-text="Hủy"
      @submit="handleSubmit"
      @cancel="handleCancel"
      @field-change="handleFieldChange"
      @field-blur="validateCategoryCode"
    />
  </div>
</template>

<script setup>
import { reactive, ref, computed, onMounted, nextTick } from "vue";
import BaseForm from "@/components/BaseForm.vue";
import axios from "axios";
import { ElMessage } from "element-plus";
import router from "@/router";
import { useRoute } from "vue-router";

const route = useRoute();
const id = route.params.id; // lấy id từ /categories/edit/:id
const isEdit = !!id; // true nếu có id
const originalCode = ref(null);

const submitLoading = ref(false);
const errors = ref({});
const formRef = ref(null);
let debounceTimer = null;
const fileList = ref([]);
const form = ref({
  name: "",
  categoryCode: "",
  description: "",
});

// Cấu hình các field
const fields = ref([
  {
    label: "Tên danh mục",
    prop: "name",
    type: "input",
    placeholder: "Nhập tên danh mục",
    required: true,
    // rules: [{ required: true, message: "Vui lòng nhập tên", trigger: "blur" }],
  },
  {
    label: "Mã danh mục",
    prop: "categoryCode",
    type: "input",
    placeholder: "Nhập mã danh mục",
    required: true,
    // rules: [{ required: true, message: "Vui lòng nhập tên", trigger: "blur" }],
  },
  {
    label: "Mô tả",
    prop: "description",
    type: "textarea",
    placeholder: "Nhập mô tả",
    rows: 4,
  },
  {
    label: "Hình ảnh",
    prop: "files",
    type: "upload",
    multiple: true,
    listType: "picture-card",
    accept: ".jpg,.png",
  },
]);

const codeValidation = reactive({
  checking: false,
  isValid: null,
  message: "",
});

onMounted(async () => {
  if (!isEdit) return; // chỉ load khi edit

  try {
    const response = await axios.get(
      `http://localhost:8080/api/categories/${encodeURIComponent(id)}`
    );

    // Cập nhật form data
    form.value = {
      name: response.data.name,
      categoryCode: response.data.categoryCode,
      description: response.data.description,
    };

    originalCode.value = response.data.categoryCode;

    // Map ảnh từ backend thành định dạng cho el-upload
    if (response.data.images && response.data.images.length > 0) {
      fileList.value = response.data.images.map((img, index) => ({
        id: img.idImage,
        uid: img.uuid || Date.now() + index, // uid bắt buộc cho el-upload
        name: img.filename || `image_${index}`,
        url: `data:image/jpeg;base64,${img.base64}`, // hiển thị từ base64
        status: "success",
        uuid: img.uuid,
        isExisting: true,
      }));
      console.log(fileList);
    }
  } catch (e) {
    console.error("Lỗi load danh mục:", e);
  }
});

// kiểm tra mã trùng trong db
const checkCategoryCodeExists = async (code) => {
  if (!code) return;

  if (code === originalCode.value) {
    codeValidation.isValid = true;
    codeValidation.message = "Mã danh mục giữ nguyên, hợp lệ";
    return;
  }
  try {
    codeValidation.checking = true;
    codeValidation.isValid = null;
    codeValidation.message = "Đang kiểm tra...";

    const categoryCodeField = fields.value.find(
      (f) => f.prop === "categoryCode"
    );
    if (categoryCodeField) {
      categoryCodeField.validation = { ...codeValidation };
    }
    const response = await axios.get(
      `http://localhost:8080/api/categories/check-code/${encodeURIComponent(
        code
      )}`
    );
    if (response.data.exists === true) {
      codeValidation.isValid = false;
      codeValidation.message = response.data.message;
    } else {
      codeValidation.isValid = true;
      codeValidation.message = response.data.message;
    }
  } catch (error) {
    if (error.response && error.response.status === 404) {
      codeValidation.isValid = true;
      codeValidation.message = "Mã danh mục có thể sử dụng";
    } else {
      codeValidation.isValid = false;
      codeValidation.message = "Không thể kiểm tra mã danh mục";
    }
  } finally {
    codeValidation.checking = false;
    // Cập nhật UI sau khi hoàn thành
    const categoryCodeField = fields.value.find(
      (f) => f.prop === "categoryCode"
    );
    if (categoryCodeField) {
      categoryCodeField.validation = { ...codeValidation };
    }
    // Force validate để hiển thị lỗi trên form
    nextTick(() => {
      // formRef.value?.validate("productCode");
    });
  }
};
// Validation rules bổ sung (ngoài field.rules)
const validateForCategoryCodeRule = async (rule, value, callback) => {
  if (!value) {
    callback();
    return;
  }

  // Nếu đang check thì chờ
  if (codeValidation.checking) {
    callback();
    return;
  }

  // Nếu chưa check hoặc value thay đổi, thực hiện check
  if (
    codeValidation.isValid === null ||
    codeValidation.lastCheckedValue !== value
  ) {
    try {
      codeValidation.checking = true;
      codeValidation.lastCheckedValue = value;
      await checkCategoryCodeExists(value);
    } catch (error) {
      console.error("Check code error:", error);
    }
  }

  // Sau khi check xong, validate kết quả
  if (codeValidation.isValid === false) {
    callback(new Error(codeValidation.message));
  } else {
    callback();
  }
};
const rules = {
  name: [
    { required: true, message: "Vui lòng nhập tên danh mục", trigger: "blur" },
    { max: 10, message: "Giới hạn tên 10 ký tự", trigger: ["blur", "change"] },
  ],
  categoryCode: [
    { required: true, message: "Vui lòng nhập mã danh mục", trigger: "blur" },
    { max: 10, message: "Giới hạn mã 10 ký tự", trigger: ["blur", "change"] },
    {
      validator: validateForCategoryCodeRule,
      trigger: ["blur", "change"],
    },
  ],
  description: [
    { min: 5, message: "Mô tả phải có ít nhất 5 ký tự", trigger: "blur" },
  ],
};

// Xóa lỗi khi user nhập lại
const clearFieldError = (field) => {
  if (errors.value[field]) {
    delete errors.value[field];
  }
};
// Khi input thay đổi (@input)
const handleFieldChange = (prop, value) => {
  console.log("Field changed:", prop, value);
  if (prop === "categoryCode") {
    clearFieldError("categoryCode");
    codeValidation.isValid = null;
    codeValidation.message = "";

    // Debounce 500ms trước khi gọi API
    if (debounceTimer) clearTimeout(debounceTimer);

    // Kiểm tra value là string và không rỗng
    const val = typeof value === "string" ? value.trim() : "";
    if (!val) return;

    debounceTimer = setTimeout(() => {
      checkCategoryCodeExists(val);
    }, 100);
  }
  if (prop === "files") {
    fileList.value = value;
  }
};
// Khi con trỏ rời khỏi input (@blur)
const validateCategoryCode = () => {
  const value = form.value.categoryCode.trim();
  if (!value) {
    codeValidation.isValid = false;
    return;
  }

  if (!codeValidation.checking && codeValidation.isValid === null) {
    checkCategoryCodeExists(value);
  }
};

// Validate form phía frontend
const validateForm = async () => {
  try {
    await formRef.value.validate();
    return true;
  } catch (error) {
    console.log("Lỗi validate phía frontend: ", error);
    return false;
  }
};
// Computed để kiểm tra có thể submit không
const canSubmit = computed(() => {
  const isCodeValid =
    isEdit && form.value.categoryCode === originalCode.value
      ? true
      : codeValidation.isValid === true;

  return (
    form.value.name &&
    form.value.categoryCode &&
    form.value.description &&
    isCodeValid
    // !codeValidation.checking &&
    // !submitLoading.value
  );
});

async function submitForm() {
  try {
    submitLoading.value = true;
    errors.value = {};
    if (!(await validateForm())) return;

    if (codeValidation.isValid !== true && !isEdit) {
      ElMessage.error("Vui lòng kiểm tra lại mã danh mục!");
      return;
    }

    const formData = new FormData();
    formData.append("name", form.value.name);
    formData.append("categoryCode", form.value.categoryCode);
    formData.append("description", form.value.description);
    fileList.value.forEach((file) => {
      // file.raw chỉ có khi user upload mới
      if (file.raw) {
        formData.append("images", file.raw);
      } else if (file.isExisting) {
        // file cũ, vẫn giữ lại id
        formData.append("idImageKeeps", file.id);
      }
    });

    let response;
    if (isEdit) {
      // update
      response = await axios.put(
        `http://localhost:8080/api/categories/${id}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      ElMessage.success("Cập nhật danh mục thành công!");
    } else {
      // add
      response = await axios.post(
        "http://localhost:8080/api/categories",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      ElMessage.success("Thêm danh mục thành công!");
    }

    console.log("Kết quả: ", response.data);
    router.push("/categories");
  } catch (error) {
    console.error("Lỗi submit form: ", error);
    handleValidationErrors(error);
  } finally {
    submitLoading.value = false;
  }
}

const handleValidationErrors = (error) => {
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data;
    if (status === 400 && data.errors) {
      Object.keys(data.errors).forEach((field) => {
        errors.value[field] = data.errors[field];
      });
      ElMessage.error("Vui lòng kiểm tra lại thông tin");
    } else if (status === 400 && data.message) {
      ElMessage.error(data.message);
    } else if (status === 400 && Array.isArray(data)) {
      data.forEach((error) => {
        if (error.field && error.message) {
          errors.value[error.field] = error.message;
        }
      });
      ElMessage.error("Vui lòng kiểm tra lại thông tin!");
    } else {
      ElMessage.error(data.message || "Có lỗi xảy ra khi lưu danh mục!");
    }
  } else {
    ElMessage.error("Không thể kết nối đến server!");
  }
};
// Sự kiện
const handleSubmit = async () => {
  console.log("Form data before submit:", form);
  console.log("Files before submit:", fileList.value);
  await submitForm();
};

const handleCancel = () => {
  console.log("Đã hủy");
  router.push("/categories");
};
</script>
<style></style>
