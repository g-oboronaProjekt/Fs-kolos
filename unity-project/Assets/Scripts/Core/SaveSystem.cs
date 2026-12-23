using System;
using System.IO;
using UnityEngine;

namespace Stav3D.Core
{
    [Serializable]
    public class StavSavePayload
    {
        public int slot;
        public int day;
        public float moneyUah;
        public float hayTons;
        public float grainTons;
        public string activeVehicleId;
        public Vector3 playerPosition;
        public string savedAtIso;
    }

    /// <summary>
    /// Повністю офлайн-збереження прогресу у JSON-файли (Android & Windows PC).
    /// </summary>
    public class SaveSystem : MonoBehaviour
    {
        private string GetSlotPath(int slot)
        {
            return Path.Combine(Application.persistentDataPath, $"stav3d_save_slot_{slot}.json");
        }

        public void SaveSlot(int slot, StavSavePayload payload)
        {
            payload.slot = slot;
            payload.savedAtIso = DateTime.Now.ToString("yyyy-MM-dd HH:mm");
            string json = JsonUtility.ToJson(payload, true);
            File.WriteAllText(GetSlotPath(slot), json);
        }

        public StavSavePayload LoadSlot(int slot)
        {
            string path = GetSlotPath(slot);
            if (!File.Exists(path)) return null;
            string json = File.ReadAllText(path);
            return JsonUtility.FromJson<StavSavePayload>(json);
        }
    }
}
