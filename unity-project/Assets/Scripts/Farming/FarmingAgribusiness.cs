using System;
using System.Collections.Generic;
using UnityEngine;
using Stav3D.World;

namespace Stav3D.Farming
{
    public enum FieldStage
    {
        Stubble,
        Plowed,
        Seeded,
        Growing,
        ReadyToHarvest
    }

    public enum CropType
    {
        None,
        Wheat,
        Corn,
        Sunflower,
        Rapeseed,
        SugarBeet
    }

    [Serializable]
    public class FarmFieldState
    {
        public int fieldId;
        public string titleUk;
        public Vector3 center;
        public Vector2 size;
        public FieldStage stage;
        public CropType crop;
        public float growthProgress;
        public float moisture = 65f;
        public float fertilizer = 30f;
        public float weeds = 5f;
        public bool ownedByPlayer;
    }

    /// <summary>
    /// Керує фермерством, покосом дикої трави на сіно, полями, агрофірмою ТОВ «Колос» та відбудовою 9 сіл громади.
    /// </summary>
    public class FarmingAgribusiness : MonoBehaviour
    {
        public TerrainReliefGenerator terrainGenerator;
        public float hayTons;
        public float grainTons;
        public float moneyUah = 18500f;

        public List<FarmFieldState> fields = new List<FarmFieldState>
        {
            new FarmFieldState { fieldId = 1, titleUk = "Поле №1 (Присадибне)", center = new Vector3(-75f, 0f, -65f), size = new Vector2(80f, 90f), stage = FieldStage.Stubble, ownedByPlayer = true },
            new FarmFieldState { fieldId = 2, titleUk = "Поле №2 (Ставкове)", center = new Vector3(110f, 0f, -120f), size = new Vector2(110f, 110f), stage = FieldStage.Plowed, ownedByPlayer = true },
            new FarmFieldState { fieldId = 3, titleUk = "Поле №3 (ТОВ «Колос»)", center = new Vector3(-240f, 0f, -310f), size = new Vector2(160f, 150f), stage = FieldStage.ReadyToHarvest, crop = CropType.Wheat, growthProgress = 100f }
        };

        public void ProcessMowerAt(Vector3 mowerWorldPos, float workWidth = 2.6f)
        {
            if (terrainGenerator == null) return;
            int cutCount = terrainGenerator.MowGrassInRadius(mowerWorldPos, workWidth);
            if (cutCount > 0)
            {
                hayTons += cutCount * 0.08f;
            }
        }

        public void SellHay(float tons)
        {
            float sell = Mathf.Min(tons, hayTons);
            if (sell <= 0f) return;
            hayTons -= sell;
            moneyUah += sell * 3200f;
        }

        public void AdvanceDayGrowth()
        {
            for (int i = 0; i < fields.Count; i++)
            {
                FarmFieldState f = fields[i];
                if (f.stage == FieldStage.Seeded || f.stage == FieldStage.Growing)
                {
                    f.growthProgress = Mathf.Min(100f, f.growthProgress + 34f);
                    f.stage = f.growthProgress >= 100f ? FieldStage.ReadyToHarvest : FieldStage.Growing;
                }
            }
        }
    }
}
