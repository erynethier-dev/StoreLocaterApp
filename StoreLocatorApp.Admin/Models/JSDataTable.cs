namespace StoreLocatorApp.Admin.Models
{
    public class dataTableReqModel
    {
        public int draw { get; set; }
        public List<Column>? columns { get; set; }
        public List<Order>? order { get; set; }
        public int start { get; set; }
        public int length { get; set; }
        public Search? search { get; set; }
        public string? type { get; set; }
        public string? message { get; set; }
        public string? application { get; set; }
        public string? allxml { get; set; }
        public string? startdate { get; set; }
        public string? enddate { get; set; }
        public string? createdby { get; set; }
        public string? updatedby { get; set; }
        public string? updatedate { get; set; }
    }
    public class Search
    {
        public string? value { get; set; }
        public bool regex { get; set; }
    }
    public class Column
    {
        public string? data { get; set; }
        public string? name { get; set; }
        public bool searchable { get; set; }
        public bool orderable { get; set; }
        public Search? search { get; set; }

    }
    public class Order
    {
        public int column { get; set; }
        public string? dir { get; set; }
    }
    public class dataTableResults<T>
    {
        public int draw;
        public int recordsTotal;
        public int recordsFiltered;
        public T[]? data;
    }
}
