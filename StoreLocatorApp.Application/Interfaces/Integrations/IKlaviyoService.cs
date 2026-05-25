using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Interfaces.Integrations
{
    public interface IKlaviyoService
    {
        Task UpsertProfileAsync(string email, string shopName);
    }
}
