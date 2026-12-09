<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <div class="flex-none my-3 rounded-lg border border-gray-200 bg-white p-3">
      <!-- 第一行：扫描 -->
      <div class="flex flex-wrap items-center gap-2">
        <v-text-field
          v-model="ip"
          label="扫描 IP / 网段"
          placeholder="例如 172.30.0.1-254"
          prepend-inner-icon="mdi-ip-network"
          hide-details
          density="compact"
          clearable
          class="w-full sm:max-w-[320px]"
        />

        <v-btn
          color="primary"
          variant="flat"
          prepend-icon="mdi-radar"
          :loading="loading"
          @click="scan"
        >
          发现设备
        </v-btn>

        <v-btn
          variant="tonal"
          prepend-icon="mdi-lan"
          :loading="loading"
          @click="scanAll"
        >
          扫描双十
        </v-btn>
      </div>

      <v-divider class="my-3" />

      <!-- 第二行：批量操作 -->
      <div class="flex flex-wrap items-center gap-2">
        <span class="mr-1 text-sm text-gray-500">批量操作</span>

        <v-btn
          size="small"
          variant="outlined"
          prepend-icon="mdi-database-refresh"
          :loading="loading"
          @click="scanWithoutClean"
        >
          不清空扫描
        </v-btn>

        <v-btn
          size="small"
          variant="outlined"
          prepend-icon="mdi-database-search"
          :loading="loading"
          @click="scanAllWithoutClean"
        >
          不清空扫描全部
        </v-btn>

        <v-btn
          size="small"
          variant="outlined"
          prepend-icon="mdi-rename-box"
          @click="syncAllDeviceNames"
        >
          同步设备名称
        </v-btn>

        <v-btn
          size="small"
          variant="outlined"
          prepend-icon="mdi-clock-sync-outline"
          @click="syncAllDeviceTimes"
        >
          同步设备时间
        </v-btn>

        <v-btn
          size="small"
          variant="outlined"
          prepend-icon="mdi-server-sync"
          @click="syncAllDeviceTimesNtpServers"
        >
          同步 NTP
        </v-btn>
      </div>

      <v-divider class="my-3" />

      <!-- 第三行：搜索和导出 -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <v-text-field
          v-model="search"
          label="搜索设备"
          placeholder="IP、型号、序列号..."
          prepend-inner-icon="mdi-magnify"
          hide-details
          density="compact"
          clearable
          class="w-full sm:max-w-[360px]"
        />

        <v-btn
          color="success"
          variant="tonal"
          prepend-icon="mdi-file-excel-outline"
          @click="exportToExcel"
        >
          导出 Excel
        </v-btn>
      </div>
    </div>

    <div class="flex-1 min-h-0 min-w-0 overflow-hidden">
      <v-data-table
        class="h-full"
        multi-sort
        expand-on-click
        :loading="loading"
        hover
        striped="even"
        density="compact"
        :search="search"
        :items-per-page="50"
        :headers="headers"
        :items="devices"
        :item-value="(item) => item.ip"
        v-model:page="pagination.pageNum"
        fixed-header
        items-per-page-text=""
        show-current-page
      >
        <template v-slot:loading>
          <v-skeleton-loader type="table-row@10"></v-skeleton-loader>
        </template>
        <template v-slot:item.DeviceInfo.serialNumber="{ value, item }">
          {{ value?.replace(item.DeviceInfo.model, "") }}
        </template>
        <template v-slot:item.InputProxyChannelStatusList="{ value, item }">
          {{ value?.length }}
        </template>
        <template v-slot:item.hddList="{ value, item }">
          {{
            value?.hdd
              ?.map(
                (h) => (h.capacity / 1024).toFixed(2) + "GB" + getHddStatus(h),
              )
              .join(",")
          }}
        </template>
        <template v-slot:item.trackDailyDistribution="{ value, item }">
          {{ getAveragePlaybackDays(value, item) }}
        </template>
        <template
          v-slot:item.data-table-expand="{
            internalItem,
            isExpanded,
            toggleExpand,
          }"
        >
          <v-btn
            :append-icon="
              isExpanded(internalItem) ? 'mdi-chevron-up' : 'mdi-chevron-down'
            "
            :text="isExpanded(internalItem) ? '收起' : '更多'"
            class="text-none"
            color="medium-emphasis"
            size="small"
            variant="text"
            width="105"
            border
            slim
            @click="toggleExpand(internalItem)"
          ></v-btn>
        </template>
        <template v-slot:expanded-row="{ columns, item }">
          <tr class="text-center">
            <td :colspan="columns.length" class="py-2">
              <v-btn size="x-small" variant="tonal" @click="preview(item.ip)"
                >预览</v-btn
              >
              <!-- <v-btn size="x-small" variant="tonal" @click="previewVLC(item.ip)">VLC预览</v-btn> -->
              <v-btn
                size="x-small"
                variant="tonal"
                @click="stopPreview(item.ip)"
                >停止预览</v-btn
              >
              <v-btn size="x-small" variant="tonal" @click="openSite(item.ip)"
                >打开网页</v-btn
              >
              <v-btn size="x-small" variant="tonal" @click="syncTime(item.ip)"
                >同步本机时间</v-btn
              >
              <v-btn
                size="x-small"
                variant="tonal"
                @click="syncTimeNtpServers(item.ip)"
                >同步NTP</v-btn
              >
              <v-dialog max-width="500">
                <template v-slot:activator="{ props: activatorProps }">
                  <v-btn
                    v-bind="activatorProps"
                    size="x-small"
                    variant="tonal"
                    @click="
                      text = JSON.stringify(
                        item.NetworkInterfaceList.NetworkInterface,
                        null,
                        2,
                      )
                    "
                    >修改ip</v-btn
                  >
                </template>
                <template v-slot:default="{ isActive }">
                  <v-card title="修改ip">
                    <v-card-text>
                      <v-textarea
                        rows="15"
                        auto-grow
                        v-model="text"
                      ></v-textarea>
                    </v-card-text>
                    <v-card-actions>
                      <v-spacer></v-spacer>
                      <v-btn
                        text="取消"
                        @click="isActive.value = false"
                      ></v-btn>
                      <v-btn
                        text="确定"
                        @click="
                          putNetworkByID(item.ip);
                          isActive.value = false;
                        "
                      ></v-btn>
                    </v-card-actions>
                  </v-card>
                </template>
              </v-dialog>
              <v-dialog max-width="500">
                <template v-slot:activator="{ props: activatorProps }">
                  <v-btn
                    v-bind="activatorProps"
                    size="x-small"
                    variant="tonal"
                    @click="text = JSON.stringify(item.DeviceInfo, null, 2)"
                    >修改设备信息</v-btn
                  >
                </template>
                <template v-slot:default="{ isActive }">
                  <v-card title="修改设备信息">
                    <v-card-text>
                      <v-textarea
                        rows="15"
                        auto-grow
                        v-model="text"
                      ></v-textarea>
                    </v-card-text>
                    <v-card-actions>
                      <v-spacer></v-spacer>
                      <v-btn
                        text="取消"
                        @click="isActive.value = false"
                      ></v-btn>
                      <v-btn
                        text="确定"
                        @click="
                          putDeviceInfo(item.ip);
                          isActive.value = false;
                        "
                      ></v-btn>
                    </v-card-actions>
                  </v-card>
                </template>
              </v-dialog>
              <v-dialog max-width="500">
                <template v-slot:activator="{ props: activatorProps }">
                  <v-btn
                    v-bind="activatorProps"
                    size="x-small"
                    variant="tonal"
                    @click="
                      text = JSON.stringify(item.VideoInputChannel, null, 2)
                    "
                    >修改通道名称</v-btn
                  >
                </template>
                <template v-slot:default="{ isActive }">
                  <v-card title="修改通道名称">
                    <v-card-text>
                      <v-textarea
                        rows="15"
                        auto-grow
                        v-model="text"
                      ></v-textarea>
                    </v-card-text>
                    <v-card-actions>
                      <v-spacer></v-spacer>
                      <v-btn
                        text="取消"
                        @click="isActive.value = false"
                      ></v-btn>
                      <v-btn
                        text="确定"
                        @click="
                          setChannelNameByID(item.ip);
                          isActive.value = false;
                        "
                      ></v-btn>
                    </v-card-actions>
                  </v-card>
                </template>
              </v-dialog>
              <v-btn
                size="x-small"
                variant="tonal"
                @click="basicRestore(item.ip)"
                >简单恢复</v-btn
              >
              <v-btn
                size="x-small"
                variant="tonal"
                @click="fullRestore(item.ip)"
                >恢复出厂设置</v-btn
              >
              <v-btn size="x-small" variant="tonal" @click="activate(item.ip)"
                >激活</v-btn
              >
              <v-btn size="x-small" variant="tonal" @click="reboot(item.ip)"
                >重启</v-btn
              >
            </td>
          </tr>
          <tr class="h-[400px]">
            <td :colspan="columns.length" class="py-2">
              <StreamPlayer
                :devices="devicesJson"
                :ref="(el) => setPlayerRef(el, item.ip)"
                class="w-[640px] h-[360px]"
              />
            </td>
          </tr>
        </template>
        <template v-slot:bottom="{ pageCount }">
          <div class="flex items-center justify-between">
            <div class="w-1/10 !px-4">共 {{ devices.length }} 个设备</div>
            <v-pagination
              class="w-8/10"
              v-model="pagination.pageNum"
              :length="pageCount"
              size="x-small"
            />
            <div class="w-1/10"></div>
          </div>
        </template>
      </v-data-table>
    </div>
  </div>
</template>

<script setup lang="ts" name="Home">
import log from "electron-log/renderer";
import StreamPlayer from "../components/StreamPlayer.vue";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc"; // 引入 UTC 插件
import timezone from "dayjs/plugin/timezone"; // 引入时区插件
import { parseRange } from "@network-utils/ip-range";

// 注册插件（这一步不能少！）
dayjs.extend(utc);
dayjs.extend(timezone);

const headers = ref([
  {
    title: "状态",
    key: "status",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "IP",
    key: "ip",
    sortable: true,
    nowrap: true,
    align: "center",
    sort: (a, b) => {
      const pa = a.split(".").map(Number);
      const pb = b.split(".").map(Number);

      for (let i = 0; i < 4; i++) {
        if (pa[i] !== pb[i]) {
          return pa[i] - pb[i];
        }
      }
      return 0;
    },
  },
  {
    title: "设备名称",
    key: "DeviceInfo.deviceName",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "通道名称",
    key: "VideoInputChannel.name",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "子网掩码",
    key: "NetworkInterfaceList.NetworkInterface.IPAddress.subnetMask",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "网关",
    key: "NetworkInterfaceList.NetworkInterface.IPAddress.DefaultGateway.ipAddress",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "设备型号",
    key: "DeviceInfo.model",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "序列号",
    key: "DeviceInfo.serialNumber",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "mac",
    key: "DeviceInfo.macAddress",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "固件版本",
    key: "DeviceInfo.firmwareVersion",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "设备描述",
    key: "DeviceInfo.deviceDescription",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "设备类型",
    key: "DeviceInfo.deviceType",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "通道数量",
    key: "InputProxyChannelStatusList",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "平均回放天数",
    key: "trackDailyDistribution",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "硬盘容量",
    key: "hddList",
    sortable: true,
    align: "center",
    nowrap: true,
  },
  {
    title: "设备ID",
    key: "DeviceInfo.deviceID",
    sortable: true,
    align: "center",
    nowrap: true,
  },
]);
const text = ref("");
const devices = ref([]);
const devicesJson = ref([]);
const search = ref("");
const pagination = reactive({
  pageNum: 1,
});
const players = reactive({});
let removeDeviceUpdatedListener: (() => void) | undefined;
let removeDeviceInitFailedListener: (() => void) | undefined;

const setPlayerRef = (el, ip) => {
  if (el) {
    players[ip] = el;
  } else {
    delete players[ip];
  }
};
onMounted(() => {
  init();
  removeDeviceUpdatedListener = window.device.onDeviceUpdated((device) => {
    const d = devices.value.find((d) => d.ip === device.ip);
    if (!d) {
      devices.value.push(device);
    } else {
      Object.assign(d, device);
    }
  });
  removeDeviceInitFailedListener = window.device.onDeviceInitFailed((ip) => {
    devices.value = devices.value.filter((d) => d.ip !== ip);
  });
  // scan()
});

async function init() {
  devicesJson.value.push(
    ...JSON.parse(await window.system.config.readDeviceConfig()),
  );
}

onUnmounted(() => {
  removeDeviceUpdatedListener?.();
  removeDeviceInitFailedListener?.();
});
// const ip = ref('192.168.1.0/24')
// const ip = ref('172.30.179.0/24')
const ip = ref("172.30.0.0/24");
// <!-- const ip = ref('172.30.8.0/24') -->
// const ip = ref('172.30.0.245')
// const ip = ref('192.168.1.64')
const ips = ref([
  // '172.30.0.0/24',
  "172.30.1.0/24",
  "172.30.42.0/24",
  "172.30.24.0/24",
  "172.30.52.0/24",
  "172.30.90.0/24",
  "172.30.184.0/24",
  "172.30.185.0/24",
  "172.30.186.0/24",
  "172.30.187.0/24",
]);
// const ips = ref([
//   '172.30.0.202',
//   '172.30.0.201',
//   '172.30.0.203',
//   '172.30.0.205',
//   '172.30.0.204',
//   '172.30.0.206',
//   '172.30.0.190',
//   '172.30.0.191',
//   '172.30.1.249',
//   '172.30.1.250',
//   '172.30.1.252',
//   '172.30.52.2',
//   '172.30.1.15',
//   '172.30.1.16',
//   '172.30.1.17',
//   '172.30.1.248',
//   '172.30.1.210',
//   '172.30.42.251',
//   '172.30.42.252',
//   '172.30.42.253',
//   '172.30.1.13',
//   '172.30.1.246',
//   '172.30.24.12',
//   '172.30.42.250',
//   '172.30.52.250',
//   '172.30.187.254',
//   '172.30.184.154',
//   '172.30.184.155',
//   '172.30.184.156',
//   '172.30.184.157',
//   '172.30.184.158',
//   '172.30.184.159',
//   '172.30.184.160',
//   '172.30.184.161',
//   '172.30.184.162',
//   '172.30.24.11',
//   '172.30.90.253',
//   '172.30.184.150',
//   '172.30.184.151',
//   '172.30.184.152',
//   '172.30.184.153',
// ])
const loading = ref(false);
const getHddStatus = (hdd) => {
  if (hdd.status === "notexist") {
    return "(不存在)";
  } else if (hdd.status === "unformatted") {
    return "(未格式化)";
  } else if (hdd.status === "error") {
    return "(出错)";
  } else if (hdd.status === "idle") {
    return "(休眠)";
  } else {
    return "";
  }
};
const getAveragePlaybackDays = () => {
  try {
    return (
      (
        value
          ?.map((track) => track.dayList.day)
          .flat(Infinity)
          .filter((r) => r.record).length /
        item?.InputProxyChannelStatusList?.length
      ).toFixed(2) + "天"
    );
  } catch (err) {
    return "";
  }
};
const scan = async () => {
  try {
    devices.value.length = 0;
    loading.value = true;
    log.info("开始扫描设备：", ip.value);
    await window.system.scan.fast(ip.value);
    loading.value = false;
  } catch (err) {
    log.error("扫描设备失败", err);
    loading.value = false;
  }
};
const scanAll = async () => {
  try {
    devices.value.length = 0;
    loading.value = true;
    log.info("开始扫描设备：", ips.value);
    await window.system.scan.scanAll([...ips.value]);
    loading.value = false;
  } catch (err) {
    log.error("扫描设备失败", err);
    loading.value = false;
  }
};
const scanWithoutClean = async () => {
  try {
    const ipv4Regex =
      /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/;
    const ips = ipv4Regex.test(ip.value) ? [ip.value] : parseRange(ip.value);
    let remainIps = ips.filter(
      (ip) => !devices.value.find((device) => device.ip === ip),
    );
    log.info("开始扫描设备：", remainIps);
    await window.system.scan.scanAll([...remainIps], true);
  } catch (err) {
    log.error("扫描设备失败", err);
  }
};
const scanAllWithoutClean = async () => {
  try {
    const ipv4Regex =
      /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/;
    let allIps = [];
    for (const ip of ips.value) {
      const tempIps = ipv4Regex.test(ip) ? [ip] : parseRange(ip);
      allIps.push(...tempIps);
    }
    let remainIps = allIps.filter(
      (ip) => !devices.value.find((device) => device.ip === ip),
    );
    log.info("开始扫描设备：", remainIps);
    await window.system.scan.scanAll([...remainIps], true);
  } catch (err) {
    log.error("扫描设备失败", err);
  }
};
const syncAllDeviceTimes = async () => {
  for (const device of devices.value) {
    try {
      await syncTime(device.ip);
    } catch (err) {
      console.error(`${device.ip}修改设备信息失败`, err);

      // 继续下一台设备
      continue;
    }
  }
};
const syncAllDeviceTimesNtpServers = async () => {
  for (const device of devices.value) {
    try {
      await syncTimeNtpServers(device.ip, device.status);
    } catch (err) {
      console.error(`${device.ip}修改设备信息失败`, err);

      // 继续下一台设备
      continue;
    }
  }
};
const syncTime = async (ip, isManual) => {
  let Time = {};
  if (isManual) {
    Time = {
      timeMode: "manual",
      localTime: dayjs(new Date()).tz("Asia/Shanghai").format(),
      timeZone: "CST-8:00:00",
    };
  } else {
    Time = {
      timeMode: "NTP",
      timeZone: "CST-8:00:00",
    };
  }
  await window.api.common.call(ip, "putTime", JSON.parse(JSON.stringify(Time)));
};
const syncTimeNtpServers = async (ip, status) => {
  if (!["修改时间成功", "修改NTP服务器成功"].includes(status)) {
    await syncTime(ip, false);
  }
  if (!["修改NTP服务器成功"].includes(status)) {
    const NTPServer = {
      id: 1,
      addressingFormatType: "ipaddress",
      ipAddress: "172.30.179.244",
      portNo: 123,
      synchronizeInterval: "60",
    };
    await window.api.common.call(
      ip,
      "putTimeNtpServersByID",
      JSON.parse(JSON.stringify(NTPServer)),
    );
  }
};
const syncAllDeviceNames = async () => {
  for (const device of devices.value) {
    try {
      if (
        device.VideoInputChannel?.name &&
        device.DeviceInfo?.deviceName !== device.VideoInputChannel.name
      ) {
        const obj = {
          ...device.DeviceInfo,
          deviceName: device.VideoInputChannel.name,
        };
        await window.api.common.call(
          device.ip,
          "putDeviceInfo",
          JSON.parse(JSON.stringify(obj)),
        );
      }
    } catch (err) {
      console.error(`${device.ip}修改设备信息失败`, err);

      // 继续下一台设备
      continue;
    }
  }
};
const exportToExcel = () => {
  window.system.data.exportToExcel(JSON.stringify(devices.value));
};
const preview = async (ip) => {
  players[ip].start(ip);
};
const previewVLC = async (ip) => {
  players[ip].start(ip);
};
const stopPreview = (ip) => {
  players[ip].stop(ip);
};
const putDeviceInfo = async (ip, DeviceInfo = text.value) => {
  window.api.common
    .call(ip, "putDeviceInfo", JSON.parse(DeviceInfo))
    .then((res) => {
      log.debug(ip, res);
    })
    .catch((err) => {
      log.error(err);
    });
};
const setChannelNameByID = async (ip) => {
  window.api.common
    .call(ip, "setChannelNameByID", JSON.parse(text.value))
    .then((res) => {
      log.debug(ip, res);
    })
    .catch((err) => {
      log.error(err);
    });
};
const putNetworkByID = async (ip) => {
  window.api.common
    .call(ip, "putNetworkByID", JSON.parse(text.value))
    .then((res) => {
      log.debug(ip, res);
    })
    .catch((err) => {
      log.error(err);
    });
};
const activate = async (ip) => {
  window.api.common
    .call(ip, "activate")
    .then((res) => {
      log.debug(res);
    })
    .catch((err) => {
      log.error(err);
    });
};
const reboot = async (ip) => {
  window.api.common
    .call(ip, "reboot")
    .then((res) => {
      log.debug(res);
    })
    .catch((err) => {
      log.error(err);
    });
};
const basicRestore = async (ip) => {
  window.api.common
    .call(ip, "basicRestore")
    .then((res) => {
      log.debug(res);
    })
    .catch((err) => {
      log.error(err);
    });
};
const fullRestore = async (ip) => {
  window.api.common
    .call(ip, "fullRestore")
    .then((res) => {
      log.debug(res);
    })
    .catch((err) => {
      log.error(err);
    });
};
const openSite = async (ip) => {
  window.device.openSite(ip);
};
</script>
<style scoped></style>
