document.addEventListener("DOMContentLoaded", () => {
  //delete confirmation
    const deleteButtons = document.querySelectorAll(".btn-delete");
  
    deleteButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        const itemName = button.dataset.name || "this item";
        const confirmed = confirm(`Are you sure you want to delete ${itemName}?`);
        if (!confirmed) {
          e.preventDefault(); 
        }
      });
    });

    //auto-dismiss messages after timeout
    const alerts = document.querySelectorAll(".alert-auto-dismiss");
    alerts.forEach((alert) => {
      setTimeout(() => {
        alert.classList.add("fade");
        setTimeout(() => alert.remove(), 500); 
      }, 3000);
    });
  
    //enable tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.forEach((tooltipTriggerEl) => {
      new bootstrap.Tooltip(tooltipTriggerEl);
    });
  });
  