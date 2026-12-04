import { createApp } from 'vue'
import App from './App.vue'
import { getLogDir } from './bridge'
import './styles/main.css'
// #if antd
import Antd from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
// #endif
// #if router
import router from './router'
// #endif
// #if pinia
import { createPinia } from 'pinia'
// #endif

const app = createApp(App)

// #if antd
app.use(Antd)
// #endif
// #if router
app.use(router)
// #endif
// #if pinia
app.use(createPinia())
// #endif

app.mount('#app')

// 排查问题时先知道日志在哪
getLogDir().then((dir) => console.log(`[log] 日志目录：${dir}`))
