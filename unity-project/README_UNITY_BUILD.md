# STAV 3D — Unity Project (URP)

Повноцінний нативний проект **STAV 3D** для **Unity 6 (6000.0.25f1)** з підтримкою **Universal Render Pipeline (URP)** для збірки під **Android (APK / AAB)** та **Windows PC (EXE)**.

## Структура проекту
- `ProjectSettings/ProjectVersion.txt` — версія редактора Unity 6 (`6000.0.25f1`).
- `Packages/manifest.json` — підключені пакети `URP`, `Input System`, `TextMeshPro`, `UGUI`, модулі `Terrain`, `Vehicles`, `Audio`, `Wind`.
- `Assets/Scenes/MainWorld.unity` — базова 3D-сцена відкритого світу української громади (`Веселий Став`, 9 сіл, пагорби, річка Інгулець, Великий Кар'єр).
- `Assets/Scripts/World/TerrainReliefGenerator.cs` — генерація 3D-рельєфу пагорбів, вирівняних майданчиків для сіл, ставка, річки, кар'єру, кущів та високої трави для покосу.
- `Assets/Scripts/World/InteractiveHomestead.cs` — інтерактивні двері та вікна хати, меблі, ліжко та диван для сну, кухонна плита.
- `Assets/Scripts/Player/FirstPersonController.cs` — рух від першої особи (WASD/Миша та Android touch), звуки кроків, інтеракція.
- `Assets/Scripts/Vehicles/VehicleController.cs` — `WheelCollider` фізика техніки (стартова техніка — **Мотоблок «Зубр» HT-105**, трактори МТЗ/Т-150, комбайни, авто), вибір **Симулятор** (МКПП R/N/1-5, зчеплення, запалювання) або **Аркада**, фари.
- `Assets/Scripts/Repair/VehicleRepairSystem.cs` — система ремонту з капотом, 9 вузлами та 10 інструментами.
- `Assets/Scripts/Farming/FarmingAgribusiness.cs` — покіс трави на сіно, оранка, посів, збір урожаю, агрофірма ТОВ «Колос».
- `Assets/Scripts/Environment/WeatherSeasonsManager.cs` — 4 пори року, цикл дня і ночі, дощ, сніг, туман, вітер.
- `Assets/Scripts/Core/GraphicsQualityManager.cs` — режими `LOW / MEDIUM / HIGH / ULTRA` та авто-балансування роздільності.
- `Assets/Scripts/Core/SaveSystem.cs` — офлайн-збереження у JSON-файли в `Application.persistentDataPath`.

## Інструкція зі збірки APK та EXE
1. Відкрийте **Unity Hub** → **Add project from disk** → оберіть папку `unity-project`.
2. Переконайтеся, що встановлені модулі **Android Build Support (SDK, NDK, OpenJDK)** та **Windows Build Support (IL2CPP)**.
3. Відкрийте сцену `Assets/Scenes/MainWorld.unity` і додайте її до **File → Build Profiles (Scene List)**.
4. Для **Android APK**: оберіть платформу **Android**, встановіть `Minimum API Level = Android 9.0 (API 28)`, `Scripting Backend = IL2CPP`, `ARM64`, та натисніть **Build (`STAV3D.apk`)**.
5. Для **Windows PC**: оберіть **Windows**, `Architecture = x86_64`, та натисніть **Build (`STAV3D.exe`)**.
