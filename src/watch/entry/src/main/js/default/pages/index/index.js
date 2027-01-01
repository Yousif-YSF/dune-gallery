// One bitmap on screen at a time. Use named resources instead of live transforms.
export default {
    data: {
        current: 0,
        zoomed: false,
        hasDetails: true,
        photo: '/common/p1.jpg'
    },
    refresh: function () {
        this.photo = '/common/' + (this.zoomed ? 'z' : 'p') + (this.current + 1) + '.jpg';
    },
    move: function (amount) {
        this.current = (this.current + amount + 5) % 5;
        this.zoomed = false;
        this.refresh();
    },
    swiped: function (event) {
        if (!event) { return; }
        if (event.direction === 'left' || event.direction === 'up') {
            this.move(1);
        } else if (event.direction === 'right' || event.direction === 'down') {
            this.move(-1);
        }
    },
    toggleZoom: function () {
        if (this.hasDetails) {
            this.zoomed = !this.zoomed;
            this.refresh();
        } else {
            this.move(1);
        }
    }
};
