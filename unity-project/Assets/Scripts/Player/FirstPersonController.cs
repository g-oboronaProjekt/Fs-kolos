using UnityEngine;

namespace Stav3D.Player
{
    public enum InteractableType
    {
        None,
        HouseDoor,
        HouseWindow,
        Bed,
        Sofa,
        Stove,
        Workbench,
        Vehicle,
        Dog
    }

    public interface IStavInteractable
    {
        InteractableType Type { get; }
        string PromptUk { get; }
        void Interact(FirstPersonController player);
    }

    /// <summary>
    /// Керування персонажем від першої особи (Windows WASD/Миша + Android сенсорний джойстик),
    /// інтеракція з дверима, вікнами, ліжком, диваном, плитою в хаті, верстатом та технікою.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class FirstPersonController : MonoBehaviour
    {
        [Header("Рух та камера")]
        public float walkSpeed = 4.6f;
        public float sprintSpeed = 7.4f;
        public float gravity = -19.6f;
        public float jumpHeight = 1.15f;
        public float mouseSensitivity = 2.0f;
        public Transform cameraHolder;

        [Header("Інтеракція")]
        public float interactDistance = 3.2f;
        public LayerMask interactLayer = ~0;

        [Header("Звуки кроків")]
        public AudioSource footstepSource;
        public AudioClip[] grassStepClips;
        public AudioClip[] woodStepClips;

        public Vector2 TouchMoveInput { get; set; }
        public Vector2 TouchLookDelta { get; set; }
        public string ActivePromptUk { get; private set; }
        public bool IsSleeping { get; private set; }

        private CharacterController _cc;
        private float _pitch;
        private float _verticalVelocity;
        private float _stepTimer;
        private IStavInteractable _focusedTarget;

        private void Awake()
        {
            _cc = GetComponent<CharacterController>();
            if (cameraHolder == null && Camera.main != null)
            {
                cameraHolder = Camera.main.transform;
            }
        }

        private void Update()
        {
            if (IsSleeping) return;

            HandleLook();
            HandleMove();
            UpdateInteractionRaycast();

            if (Input.GetKeyDown(KeyCode.E))
            {
                TriggerInteract();
            }
        }

        private void HandleLook()
        {
            float lookX = Input.GetAxis("Mouse X") * mouseSensitivity + TouchLookDelta.x;
            float lookY = Input.GetAxis("Mouse Y") * mouseSensitivity + TouchLookDelta.y;
            TouchLookDelta = Vector2.zero;

            transform.Rotate(Vector3.up * lookX);
            _pitch = Mathf.Clamp(_pitch - lookY, -82f, 82f);
            if (cameraHolder != null)
            {
                cameraHolder.localRotation = Quaternion.Euler(_pitch, 0f, 0f);
            }
        }

        private void HandleMove()
        {
            float h = Mathf.Clamp(Input.GetAxisRaw("Horizontal") + TouchMoveInput.x, -1f, 1f);
            float v = Mathf.Clamp(Input.GetAxisRaw("Vertical") + TouchMoveInput.y, -1f, 1f);
            bool sprinting = Input.GetKey(KeyCode.LeftShift);

            Vector3 move = (transform.right * h + transform.forward * v).normalized;
            float speed = sprinting ? sprintSpeed : walkSpeed;

            if (_cc.isGrounded && _verticalVelocity < 0f)
            {
                _verticalVelocity = -2f;
            }
            if (_cc.isGrounded && Input.GetKeyDown(KeyCode.Space))
            {
                _verticalVelocity = Mathf.Sqrt(jumpHeight * -2f * gravity);
            }

            _verticalVelocity += gravity * Time.deltaTime;
            Vector3 velocity = move * speed + Vector3.up * _verticalVelocity;
            _cc.Move(velocity * Time.deltaTime);

            if (move.sqrMagnitude > 0.1f && _cc.isGrounded)
            {
                _stepTimer -= Time.deltaTime * (sprinting ? 1.4f : 1.0f);
                if (_stepTimer <= 0f)
                {
                    PlayFootstep();
                    _stepTimer = 0.44f;
                }
            }
        }

        private void UpdateInteractionRaycast()
        {
            _focusedTarget = null;
            ActivePromptUk = string.Empty;

            if (cameraHolder == null) return;
            Ray ray = new Ray(cameraHolder.position, cameraHolder.forward);
            if (Physics.Raycast(ray, out RaycastHit hit, interactDistance, interactLayer))
            {
                IStavInteractable target = hit.collider.GetComponentInParent<IStavInteractable>();
                if (target != null)
                {
                    _focusedTarget = target;
                    ActivePromptUk = target.PromptUk;
                }
            }
        }

        public void TriggerInteract()
        {
            _focusedTarget?.Interact(this);
        }

        public void RestOnFurniture(string furnitureLabel, float staminaRestore)
        {
            IsSleeping = true;
            Debug.Log($"[STAV 3D] Персонаж відпочиває ({furnitureLabel}), +{staminaRestore}% бадьорості.");
            IsSleeping = false;
        }

        private void PlayFootstep()
        {
            if (footstepSource == null) return;
            AudioClip[] pool = grassStepClips;
            if (pool != null && pool.Length > 0)
            {
                footstepSource.pitch = Random.Range(0.92f, 1.08f);
                footstepSource.PlayOneShot(pool[Random.Range(0, pool.Length)]);
            }
        }
    }
}
