import { createApp } from 'vue'
import App from './App.vue'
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
