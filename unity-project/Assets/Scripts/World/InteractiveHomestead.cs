using UnityEngine;
using Stav3D.Player;

namespace Stav3D.World
{
    /// <summary>
    /// Інтерактивні елементи української хати: вхідні двері, вікно, плита для приготування їжі,
    /// а також ліжко і диван для сну та відновлення бадьорості.
    /// </summary>
    public class InteractiveHomestead : MonoBehaviour, IStavInteractable
    {
        public InteractableType interactableType = InteractableType.HouseDoor;
        public Transform animatedPivot;
        public Light stoveBurnerLight;
        public AudioSource interactAudio;

        private bool _isOpen;
        private float _currentAngle;

        public InteractableType Type => interactableType;

        public int firewoodStock = 4;

        public string PromptUk
        {
            get
            {
                switch (interactableType)
                {
                    case InteractableType.HouseDoor: return _isOpen ? "[E] Зачинити двері" : "[E] Відчинити двері";
                    case InteractableType.HouseWindow: return _isOpen ? "[E] Зачинити вікно" : "[E] Відчинити вікно";
                    case InteractableType.Bed: return "[E] Лягти спати на ліжко";
                    case InteractableType.Sofa: return "[E] Відпочити на дивані";
                    case InteractableType.Stove: return $"[E] Розтопити піч на дровах ({firewoodStock} дров)";
                    default: return "[E] Взаємодіяти";
                }
            }
        }

        private void Update()
        {
            if (animatedPivot == null) return;
            if (interactableType == InteractableType.HouseDoor)
            {
                _currentAngle = Mathf.Lerp(_currentAngle, _isOpen ? -92f : 0f, Time.deltaTime * 6f);
                animatedPivot.localRotation = Quaternion.Euler(0f, _currentAngle, 0f);
            }
            else if (interactableType == InteractableType.HouseWindow)
            {
                _currentAngle = Mathf.Lerp(_currentAngle, _isOpen ? 72f : 0f, Time.deltaTime * 6f);
                animatedPivot.localRotation = Quaternion.Euler(0f, _currentAngle, 0f);
            }
        }

        public void Interact(FirstPersonController player)
        {
            if (interactAudio != null) interactAudio.Play();

            switch (interactableType)
            {
                case InteractableType.HouseDoor:
                case InteractableType.HouseWindow:
                    _isOpen = !_isOpen;
                    break;
                case InteractableType.Bed:
                    player.RestOnFurniture("Ліжко", 100f);
                    break;
                case InteractableType.Sofa:
                    player.RestOnFurniture("Диван", 60f);
                    break;
                case InteractableType.Stove:
                    if (firewoodStock <= 0) return;
                    firewoodStock--;
                    _isOpen = true;
                    if (stoveBurnerLight != null) stoveBurnerLight.enabled = true;
                    break;
            }
        }
    }
}
