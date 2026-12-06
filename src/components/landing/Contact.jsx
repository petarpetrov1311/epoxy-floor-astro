import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';

export default function Contact({ children }) {
  return (
    <section id="contact" className="bg-muted/30 py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mb-12 text-center">
          <div>
            <h2 className="mb-3 text-3xl font-bold text-foreground md:text-4xl">Заявете оферта</h2>
            <div className="mx-auto mb-5 h-1 w-16 bg-primary" />
            <p className="mx-auto max-w-xl text-muted-foreground">
              Пишете ни и наш служител ще се свърже с Вас, за да Ви изготви персонална
              оферта, съобразена с Вашите изисквания.
            </p>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-3">
          <div
            className="space-y-8"
          >
            <div>
              <h3 className="mb-6 text-lg font-bold text-foreground">Контакти</h3>
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Phone className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Телефон</p>
                    <a href="tel:+359898512776" className="font-semibold text-foreground transition-colors hover:text-primary">
                      +359 898 512 776
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Mail className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Email</p>
                    <a href="mailto:epoxy_fl@abv.bg" className="font-semibold text-foreground transition-colors hover:text-primary">
                      epoxy_fl@abv.bg
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <MapPin className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Местоположение</p>
                    <p className="font-semibold text-foreground">гр. Шумен</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex h-52 flex-col items-center justify-center gap-3 rounded-lg border border-border bg-muted/40 p-6 text-center shadow-sm">
              <MapPin className="h-7 w-7 text-primary" aria-hidden="true" />
              <p className="max-w-xs text-sm text-muted-foreground">
                Картата се зарежда от Google Maps само след съгласие или след натискане на
                „Покажи картата“ на страница „Контакти“.
              </p>
              <a
                href="https://www.google.com/maps/search/?api=1&query=EPOXY+FLOORS+%D0%A8%D1%83%D0%BC%D0%B5%D0%BD"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-primary"
              >
                Отворете в Google Maps
              </a>
            </div>
          </div>

          <div
            className="lg:col-span-2"
          >
            <div className="rounded-lg border border-border bg-white p-8 shadow-sm">
              <h3 className="mb-6 text-xl font-bold text-foreground">Заявка за оферта</h3>

              {children}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
