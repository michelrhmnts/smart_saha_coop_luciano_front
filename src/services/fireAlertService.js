import {
  getFireAlerts,
  generateFireAlerts,
  sendFireAlert,
  sendSingleFireAlert,
  sendAllFireAlerts,
  testFireAlertSms,
  getSmsInfo,
} from "../api/fireAlert";

const fireAlertService = {
  getFireAlerts: async () => {
    return await getFireAlerts();
  },

  generateFireAlerts: async (
    radiusKm = 5,
    period = "7d"
  ) => {
    return await generateFireAlerts(
      radiusKm,
      period
    );
  },

  sendFireAlert: async (alertId, recipient = null, alertType = "sms", message = null) => {
    return await sendFireAlert(alertId, recipient, alertType, message);
  },

  sendSingleFireAlert: async (params) => {
    return await sendSingleFireAlert(params);
  },

  sendAllFireAlerts: async (recipient = null, alertType = "sms", message = null) => {
    return await sendAllFireAlerts(recipient, alertType, message);
  },

  testFireAlertSms: async (phone, message = null) => {
    return await testFireAlertSms(phone, message);
  },

  getSmsInfo: async () => {
    return await getSmsInfo();
  },
};

export default fireAlertService;