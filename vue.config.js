const { defineConfig } = require("@vue/cli-service");
module.exports = defineConfig({
  transpileDependencies: [],
  lintOnSave: false, // Tắt ESLint tạm thời
  devServer: {
    port: 8081,
  },
});
