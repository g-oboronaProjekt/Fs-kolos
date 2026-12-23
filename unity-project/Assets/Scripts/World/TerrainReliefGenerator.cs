using System.Collections.Generic;
using UnityEngine;

namespace Stav3D.World
{
    /// <summary>
    /// Генерує 3D-рельєф українського степу (пагорби, низини, ставок, річка Інгулець,
    /// Великий Кар'єр) та розміщує кущі, високу траву для покосу й вирівняні майданчики сіл.
    /// </summary>
    public class TerrainReliefGenerator : MonoBehaviour
    {
        [Header("Параметри карти світу")]
        public int terrainResolution = 513;
        public float worldSize = 4000f;
        public float maxTerrainHeight = 85f;
        public float baseGroundOffset = 25f;

        [Header("Префаби рослинності")]
        public GameObject bushPrefab;
        public GameObject mowableGrassPrefab;
        public int bushCount = 360;
        public int mowableGrassCount = 720;

        private Terrain _terrain;
        private readonly List<GameObject> _mowableClumps = new List<GameObject>();

        private struct PadZone
        {
            public float X;
            public float Z;
            public float Radius;
            public float TargetHeight;
        }

        private readonly PadZone[] _villagePads =
        {
            new PadZone { X = 0f, Z = 0f, Radius = 58f, TargetHeight = 0f },        // Веселий Став
            new PadZone { X = -120f, Z = -280f, Radius = 48f, TargetHeight = 2.5f }, // Зелений Гай
            new PadZone { X = 260f, Z = -620f, Radius = 52f, TargetHeight = 4.2f },  // Вишневе
            new PadZone { X = 110f, Z = -920f, Radius = 55f, TargetHeight = 5.0f },  // Карпівка
            new PadZone { X = 640f, Z = -1200f, Radius = 60f, TargetHeight = 3.5f }, // Широка Дача
            new PadZone { X = 520f, Z = 480f, Radius = 50f, TargetHeight = -1.2f },  // Могилівка
            new PadZone { X = 780f, Z = 880f, Radius = 50f, TargetHeight = -2.0f },  // Андріївка
            new PadZone { X = 960f, Z = 1320f, Radius = 52f, TargetHeight = -2.8f }, // Щасливе
            new PadZone { X = 320f, Z = 1280f, Radius = 48f, TargetHeight = -2.4f }  // Сидорівка
        };

        private void Awake()
        {
            BuildTerrain();
            SpawnBushesAndMowableGrass();
        }

        public float SampleWorldHeight(float x, float z)
        {
            float hills =
                Mathf.Sin(x * 0.0032f) * Mathf.Cos(z * 0.0029f) * 9.5f +
                Mathf.Sin(x * 0.0078f + 1.2f) * Mathf.Sin(z * 0.0071f) * 4.4f +
                Mathf.Cos((x - z) * 0.0021f) * 5.2f;

            float height = hills;

            // Ставок біля Веселого Ставу
            float pondDist = Vector2.Distance(new Vector2(x, z), new Vector2(-120f, 110f));
            if (pondDist < 105f)
            {
                float t = 1f - Mathf.SmoothStep(35f, 105f, pondDist);
                height = Mathf.Lerp(height, -4.8f, t);
            }

            // Русло річки Інгулець
            float riverCenterZ = 820f + Mathf.Sin(x * 0.0045f) * 140f;
            float riverDist = Mathf.Abs(z - riverCenterZ);
            if (riverDist < 68f)
            {
                float rt = 1f - Mathf.SmoothStep(18f, 68f, riverDist);
                height = Mathf.Lerp(height, -5.2f, rt);
            }

            // Глибокий Великий Кар'єр
            float quarryDist = Vector2.Distance(new Vector2(x, z), new Vector2(1240f, -680f));
            if (quarryDist < 220f)
            {
                float qt = 1f - Mathf.SmoothStep(65f, 220f, quarryDist);
                height -= qt * 18.5f;
            }

            // Вирівнювання майданчиків для хат, ферми та сіл
            for (int i = 0; i < _villagePads.Length; i++)
            {
                PadZone pad = _villagePads[i];
                float dist = Vector2.Distance(new Vector2(x, z), new Vector2(pad.X, pad.Z));
                if (dist < pad.Radius * 1.45f)
                {
                    float blend = 1f - Mathf.SmoothStep(pad.Radius * 0.65f, pad.Radius * 1.45f, dist);
                    height = Mathf.Lerp(height, pad.TargetHeight, blend);
                }
            }

            return height;
        }

        private void BuildTerrain()
        {
            TerrainData data = new TerrainData
            {
                heightmapResolution = terrainResolution,
                size = new Vector3(worldSize, maxTerrainHeight, worldSize)
            };

            float[,] heights = new float[terrainResolution, terrainResolution];
            float half = worldSize * 0.5f;

            for (int zIdx = 0; zIdx < terrainResolution; zIdx++)
            {
                float worldZ = (zIdx / (float)(terrainResolution - 1)) * worldSize - half;
                for (int xIdx = 0; xIdx < terrainResolution; xIdx++)
                {
                    float worldX = (xIdx / (float)(terrainResolution - 1)) * worldSize - half;
                    float h = (SampleWorldHeight(worldX, worldZ) + baseGroundOffset) / maxTerrainHeight;
                    heights[zIdx, xIdx] = Mathf.Clamp01(h);
                }
            }

            data.SetHeights(0, 0, heights);
            GameObject terrainObj = Terrain.CreateTerrainGameObject(data);
            terrainObj.name = "UkrainianSteppeTerrain";
            terrainObj.transform.SetParent(transform);
            terrainObj.transform.position = new Vector3(-half, -baseGroundOffset, -half);
            _terrain = terrainObj.GetComponent<Terrain>();
        }

        private void SpawnBushesAndMowableGrass()
        {
            Random.InitState(202604);
            for (int i = 0; i < bushCount; i++)
            {
                float x = Random.Range(-1400f, 1400f);
                float z = Random.Range(-1400f, 1400f);
                float y = SampleWorldHeight(x, z);
                if (y < -0.5f || Vector2.Distance(new Vector2(x, z), Vector2.zero) < 28f) continue;

                GameObject bush = bushPrefab != null
                    ? Instantiate(bushPrefab, new Vector3(x, y, z), Quaternion.Euler(0, Random.Range(0f, 360f), 0), transform)
                    : CreateFallbackBush(new Vector3(x, y, z));
                bush.name = $"Bush_{i}";
            }

            for (int i = 0; i < mowableGrassCount; i++)
            {
                float x = Random.Range(-950f, 950f);
                float z = Random.Range(-950f, 950f);
                float y = SampleWorldHeight(x, z);
                if (y < -0.3f || Vector2.Distance(new Vector2(x, z), Vector2.zero) < 18f) continue;

                GameObject grass = mowableGrassPrefab != null
                    ? Instantiate(mowableGrassPrefab, new Vector3(x, y, z), Quaternion.Euler(0, Random.Range(0f, 360f), 0), transform)
                    : CreateFallbackMowableGrass(new Vector3(x, y, z));
                grass.tag = "MowableGrass";
                _mowableClumps.Add(grass);
            }

            // Посадки (лісосмуги) вздовж полів та доріг (можна спиляти на дрова)
            for (int row = -1; row <= 1; row += 2)
            {
                for (float z = -1020f; z <= -160f; z += 16f)
                {
                    float tx = row * 155f + Random.Range(-3f, 3f);
                    float ty = SampleWorldHeight(tx, z);
                    GameObject tree = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                    tree.name = "CuttableWindbreakTree";
                    tree.tag = "CuttableTree";
                    tree.transform.SetParent(transform);
                    tree.transform.position = new Vector3(tx, ty + 2.2f, z);
                    tree.transform.localScale = new Vector3(0.45f, 2.2f, 0.45f);
                }
            }
        }

        public int MowGrassInRadius(Vector3 worldPos, float radius)
        {
            int mowed = 0;
            for (int i = _mowableClumps.Count - 1; i >= 0; i--)
            {
                GameObject clump = _mowableClumps[i];
                if (clump == null || !clump.activeSelf) continue;
                if (Vector3.Distance(clump.transform.position, worldPos) <= radius)
                {
                    clump.SetActive(false);
                    mowed++;
                }
            }
            return mowed;
        }

        private GameObject CreateFallbackBush(Vector3 pos)
        {
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            go.transform.SetParent(transform);
            go.transform.position = pos + Vector3.up * 0.65f;
            go.transform.localScale = new Vector3(1.8f, 1.3f, 1.8f);
            go.GetComponent<Renderer>().material.color = new Color(0.18f, 0.39f, 0.14f);
            return go;
        }

        private GameObject CreateFallbackMowableGrass(Vector3 pos)
        {
            GameObject go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.transform.SetParent(transform);
            go.transform.position = pos + Vector3.up * 0.45f;
            go.transform.localScale = new Vector3(1.1f, 0.9f, 1.1f);
            go.GetComponent<Renderer>().material.color = new Color(0.32f, 0.56f, 0.18f);
            return go;
        }
    }
}
