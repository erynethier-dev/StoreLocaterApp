using StoreLocatorApp.Application.DTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Interfaces
{
    public interface IWebhookService
    {
        Task CreateWebhookAsync(string topic, string callbackUrl, string shopName, string accessToken);
    }
}
