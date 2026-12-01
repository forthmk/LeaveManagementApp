namespace TestProject.Models
{
    public class HolidayModel
    {
        public int holiday_Id { get; set; }
        public string holiday_Name { get; set; } = string.Empty;
        public DateTime holiday_Date { get; set; }
        public string holiday_Description { get; set; } = string.Empty;
        public DateTime createdAt { get; set; } = DateTime.UtcNow;
        public DateTime updatedAt { get; set; } = DateTime.UtcNow;
    }
}
