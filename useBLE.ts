import { useMemo, useState } from "react";
import { PermissionsAndroid, Platform } from "react-native";
import { BleError, BleManager, Characteristic, Device } from "react-native-ble-plx";

import * as ExpoDevice from "expo-device";

const UUID = "00002a37-0000-1000-8000-00805f9b34fb"; // These come from the manufacturer data
const CHARACTERISTIC = "00002a38-0000-1000-8000-00805f9b34fb"; // These come from the manufacturer data
interface BluetoothLowEnergyAPI {
    requestPermissions(): Promise<boolean>;
    scanForPeripherals(): void;
    allDevices: Device[];
    connectToDevice(device: Device): Promise<void>;
    connectedDevice: Device | null;
    heartRate: number;
}

function useBLE(): BluetoothLowEnergyAPI {
    const bleManager = useMemo(() => {
        return new BleManager();
    }, []);

    const [allDevices, setAllDevices] = useState<Device[]>([]);
    const [connectedDevice, setConnectedDevice] = useState<Device | null>(null);
    const [heartRate, setHeartRate] = useState<number>(-1);

    const requestAndroid31Permissions = async () => {
        const bluetoothScanPermission = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            {
                title: "Bluetooth Scan Permission",
                message: "This app needs access to your Bluetooth scan to connect to nearby devices.",
                buttonPositive: "OK",
            },
        );

        const bluetoothConnectPermission = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            {
                title: "Bluetooth Scan Permission",
                message: "This app needs access to your Bluetooth scan to connect to nearby devices.",
                buttonPositive: "OK",
            },
        );

        const bluetoothFineLocationPermission = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
                title: "Bluetooth Scan Permission",
                message: "This app needs access to your Bluetooth scan to connect to nearby devices.",
                buttonPositive: "OK",
            },
        );

        return (
            bluetoothScanPermission === PermissionsAndroid.RESULTS.GRANTED &&
            bluetoothConnectPermission === PermissionsAndroid.RESULTS.GRANTED &&
            bluetoothFineLocationPermission === PermissionsAndroid.RESULTS.GRANTED
        );
    };

    const requestPermissions = async () => {
        if (Platform.OS === "android") {
            if ((ExpoDevice.platformApiLevel ?? -1) < 31) {
                const granted = await PermissionsAndroid.request(
                    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
                    {
                        title: "Bluetooth Scan Permission",
                        message: "This app needs access to your Bluetooth scan to connect to nearby devices.",
                        buttonPositive: "OK",
                    },
                );

                return granted === PermissionsAndroid.RESULTS.GRANTED;
            } else {
                return await requestAndroid31Permissions();
            }
        } else {
            return true;
        }
    };

    const isDuplicateDevice = (devices: Device[], nextDevice: Device) => {
        return devices.findIndex(device => device.id === nextDevice.id) > -1;
    };

    const scanForPeripherals = () =>
        bleManager.startDeviceScan(null, null, (error, device) => {
          if (error) {
            console.log(error);
          }
          if (device) {
            setAllDevices((prevState: Device[]) => {
              if (!isDuplicateDevice(prevState, device) && device.name) {
                console.log("device", device);
                return [...prevState, device];
              }
              return prevState;
            });
          }
        });

    const onUpdate = (error: BleError | null, characteristic: Characteristic | null) => {
        console.log("error", error);
        console.log("characteristic", characteristic);
    }

    const connectToDevice = async (device: Device) => {
        try {
            const connectedDevice = await bleManager.connectToDevice(device.id);
            setConnectedDevice(connectedDevice);
            await connectedDevice.discoverAllServicesAndCharacteristics();

            bleManager.stopDeviceScan();

            startStreamingData(connectedDevice);
        } catch (error) {
            console.log("error", error);
        }
    }
    const startStreamingData = async (device: Device) => {
        if (device) {
            device.monitorCharacteristicForService(UUID, CHARACTERISTIC, onUpdate);
        } else {
            console.log("device is null");
        }
    }

    return {
        requestPermissions,
        scanForPeripherals,
        allDevices,
        connectToDevice,
        connectedDevice,
        heartRate,
    };
}

export default useBLE;
