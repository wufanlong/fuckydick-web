<template>
  <div class="h-full w-full flex flex-row min-w-0 min-h-0">
    <v-tabs v-model="tab" class="h-full w-23" align-tabs="center" direction="vertical" color="deep-purple-accent-4">
      <v-tab v-for="tab in tabs" :key="tab.value" :value="tab.value">
        {{ tab.label }}
      </v-tab>
    </v-tabs>
    <v-divider vertical inset class="mx-2 flex-shrink-0"></v-divider>
    <router-view class="flex-1 min-w-0 min-h-0"/>
  </div>
</template>

<script setup lang="ts" name="Layout">
import { useRouter } from 'vue-router'
const router = useRouter();
const tab = ref("1")
const tabs = [
  { label: "首页", value: "1", name: "Home" },
  { label: "录像机", value: "2", name: "Recorders" },
  { label: "配置", value: "3", name: "Config" },
  { label: "日志", value: "4", name: "Log" },
]
watch(tab, (newVal) => {
  const selectedTab = tabs.find((t) => t.value === newVal)
  if (selectedTab) {
    router.replace({ name: selectedTab.name })
  }
})

</script>