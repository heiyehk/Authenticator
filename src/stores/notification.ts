import { defineStore } from "pinia";
import { ref, reactive } from "vue";
import { useStyleStore } from "./style";

export const useNotificationStore = defineStore("notification", () => {
  const message = reactive<string[]>([]);
  const confirmMessage = ref("");
  const messageIdle = ref(true);
  const notification = ref("");

  function alert(msg: string) {
    message.unshift(msg);
  }

  function closeAlert() {
    messageIdle.value = false;
    message.shift();
    setTimeout(() => {
      messageIdle.value = true;
    }, 200);
  }

  function setConfirm(msg: string) {
    confirmMessage.value = msg;
  }

  function setNotification(msg: string) {
    notification.value = msg;
  }

  async function confirm(msg: string): Promise<boolean> {
    return new Promise((resolve) => {
      setConfirm(msg);
      const handler = (event: Event) => {
        setConfirm("");
        window.removeEventListener("confirm", handler);
        if (!isCustomEvent(event)) {
          resolve(false);
          return;
        }
        resolve(event.detail);
      };
      window.addEventListener("confirm", handler);
    });
  }

  function ephermalMessage(msg: string) {
    setNotification(msg);
    const styleStore = useStyleStore();
    styleStore.showNotification();
  }

  return {
    message,
    confirmMessage,
    messageIdle,
    notification,
    alert,
    closeAlert,
    setConfirm,
    setNotification,
    confirm,
    ephermalMessage,
  };
});

function isCustomEvent(event: Event): event is CustomEvent {
  return "detail" in event;
}
