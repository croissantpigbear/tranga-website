export default defineAppConfig({
    ui: {
        colors: { primary: 'pink', secondary: 'blue', success: 'green', info: 'cyan', warning: 'yellow', error: 'red', neutral: 'zinc' },
        // Switches: the default "off" track is nearly the same grey as shaded cards (bg-elevated), so an off switch
        // showed only a dark dot. A clearly lighter/darker track and a white knob make on and off obvious everywhere.
        switch: {
            slots: {
                base: 'data-[state=unchecked]:bg-zinc-300 dark:data-[state=unchecked]:bg-zinc-600 ring-1 ring-inset ring-black/5 dark:ring-white/10',
                thumb: 'bg-white shadow-md',
            },
        },
    },
});
