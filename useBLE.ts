import { useMemo, useState } from "react";
import { PermissionsAndroid, Platform } from "react-native";
import { BleManager, Device } from "react-native-ble-plx";

import * as ExpoDevice from "expo-device";

interface BluetoothLowEnergyAPI {
    requestPermissions(): Promise<boolean>;
    scanForPeripherals(): void;
    allDevices: Device[];
}

function useBLE(): BluetoothLowEnergyAPI {
    const bleManager = useMemo(() => {
        return new BleManager();
    }, []);

    const [allDevices, setAllDevices] = useState<Device[]>([]);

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
        return devices.findIndex(device => device.id === nextDevice.id) !== -1;
    };

    const scanForPeripherals = () => {
        bleManager.startDeviceScan(null, null, (error, device) => {
            if (error) {
                console.log(error);
            }
            if (!device) {
                return;
            }

            if (isDuplicateDevice(allDevices, device)) {
                return;
            }
            console.log("device", device);
            setAllDevices(prevDevices => [...prevDevices, device]);
        });
    }

    return {
        requestPermissions,
        scanForPeripherals,
        allDevices,
    };
}

export default useBLE;
