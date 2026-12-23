using System;
using System.Collections.Generic;
using UnityEngine;

namespace Stav3D.Repair
{
    public enum ToolType
    {
        Wrench13,
        Wrench17,
        SocketSet,
        Screwdriver,
        Jack,
        OilCan,
        Tester,
        Hammer,
        Welder,
        Pump
    }

    [Serializable]
    public class VehiclePartState
    {
        public string id;
        public string nameUk;
        public float wear; // 0 = зношено, 100 = новий
        public ToolType requiredTool;
        public int boltCount;
        public int fastenedBolts;
        public float repairCost;
    }

    /// <summary>
    /// Детальна система ремонту техніки у стилі My Summer Car:
    /// відкриття капота, діагностика 9 вузлів та обслуговування 10 реалістичними інструментами.
    /// </summary>
    public class VehicleRepairSystem : MonoBehaviour
    {
        [Header("Стан капота та інструмент")]
        public Transform hoodPivot;
        public bool hoodOpen;
        public ToolType activeTool = ToolType.Wrench13;

        [Header("Вузли під капотом")]
        public List<VehiclePartState> parts = new List<VehiclePartState>
        {
            new VehiclePartState { id = "battery", nameUk = "Акумулятор 12В", wear = 82f, requiredTool = ToolType.Wrench13, boltCount = 2, fastenedBolts = 2, repairCost = 950f },
            new VehiclePartState { id = "alternator", nameUk = "Генератор", wear = 78f, requiredTool = ToolType.Wrench13, boltCount = 3, fastenedBolts = 3, repairCost = 1450f },
            new VehiclePartState { id = "oil_filter", nameUk = "Масляний фільтр", wear = 74f, requiredTool = ToolType.Wrench17, boltCount = 1, fastenedBolts = 1, repairCost = 420f },
            new VehiclePartState { id = "belts", nameUk = "Ремінь приводу", wear = 70f, requiredTool = ToolType.Screwdriver, boltCount = 2, fastenedBolts = 2, repairCost = 360f },
            new VehiclePartState { id = "spark_plug", nameUk = "Свічка / Форсунка", wear = 76f, requiredTool = ToolType.SocketSet, boltCount = 4, fastenedBolts = 4, repairCost = 640f },
            new VehiclePartState { id = "radiator", nameUk = "Радіатор охолодження", wear = 84f, requiredTool = ToolType.Welder, boltCount = 4, fastenedBolts = 4, repairCost = 1800f },
            new VehiclePartState { id = "starter", nameUk = "Стартер", wear = 80f, requiredTool = ToolType.Tester, boltCount = 3, fastenedBolts = 3, repairCost = 1250f },
            new VehiclePartState { id = "oil_sump", nameUk = "Моторна олива", wear = 85f, requiredTool = ToolType.OilCan, boltCount = 1, fastenedBolts = 1, repairCost = 520f },
            new VehiclePartState { id = "tires", nameUk = "Шини та тиск", wear = 88f, requiredTool = ToolType.Pump, boltCount = 4, fastenedBolts = 4, repairCost = 700f }
        };

        private float _hoodAngle;

        private void Update()
        {
            if (hoodPivot != null)
            {
                float targetAngle = hoodOpen ? -58f : 0f;
                _hoodAngle = Mathf.Lerp(_hoodAngle, targetAngle, Time.deltaTime * 6f);
                hoodPivot.localRotation = Quaternion.Euler(_hoodAngle, 0f, 0f);
            }
        }

        public void ToggleHood()
        {
            hoodOpen = !hoodOpen;
        }

        public bool ServicePart(string partId)
        {
            VehiclePartState part = parts.Find(p => p.id == partId);
            if (part == null) return false;
            if (part.requiredTool != activeTool) return false;

            part.fastenedBolts = part.boltCount;
            part.wear = 100f;
            return true;
        }

        public float GetAverageCondition()
        {
            if (parts.Count == 0) return 100f;
            float sum = 0f;
            for (int i = 0; i < parts.Count; i++) sum += parts[i].wear;
            return sum / parts.Count;
        }
    }
}
