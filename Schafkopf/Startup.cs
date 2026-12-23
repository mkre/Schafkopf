using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.HttpsPolicy;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Schafkopf.Hubs;
using Schafkopf.Models;

namespace Schafkopf
{
    public class Startup
    {
        public Startup(IConfiguration configuration)
        {
            Configuration = configuration;
        }

        public IConfiguration Configuration { get; }

        // This method gets called by the runtime. Use this method to add services to the container.
        public void ConfigureServices(IServiceCollection services)
        {
            services.AddControllersWithViews();
            services.AddSignalR();
            services.Configure<CookiePolicyOptions>(options =>
            {
                options.CheckConsentNeeded = context => true;
                options.MinimumSameSitePolicy = SameSiteMode.Strict;
            });
        }

        // This method gets called by the runtime. Use this method to configure the HTTP request pipeline.
        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            if (env.IsDevelopment())
            {
                app.UseDeveloperExceptionPage();
            }
            else
            {
                app.UseExceptionHandler("/Home/Error");
                // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
                app.UseHsts();
                app.UseHttpsRedirection();
            }
            // Content types for card image formats beyond the defaults (which already
            // cover .svg, .png, .jpg, .gif). All cards of a deck share one format.
            var contentTypeProvider = new FileExtensionContentTypeProvider();
            contentTypeProvider.Mappings[".tif"] = "image/tiff";
            contentTypeProvider.Mappings[".tiff"] = "image/tiff";
            contentTypeProvider.Mappings[".webp"] = "image/webp";
            contentTypeProvider.Mappings[".avif"] = "image/avif";
            contentTypeProvider.Mappings[".bmp"] = "image/bmp";
            // Serve custom card decks from the mounted folder (see CardDeckProvider.CustomDecksPath)
            // under the same /carddecks URL path as the built-in decks. Registered first,
            // so a custom deck can also override a built-in deck of the same name.
            if (Directory.Exists(CardDeckProvider.CustomDecksPath))
            {
                app.UseStaticFiles(new StaticFileOptions
                {
                    FileProvider = new PhysicalFileProvider(CardDeckProvider.CustomDecksPath),
                    RequestPath = "/carddecks",
                    ContentTypeProvider = contentTypeProvider
                });
            }
            app.UseStaticFiles(new StaticFileOptions
            {
                ContentTypeProvider = contentTypeProvider
            });

            app.UseRouting();

            app.UseAuthorization();

            app.UseEndpoints(endpoints =>
            {
                endpoints.MapControllerRoute(
                    name: "default",
                    pattern: "{controller=Home}/{action=Index}/{id?}");
                endpoints.MapHub<SchafkopfHub>("/schafkopfHub");
            });
        }
    }
}
