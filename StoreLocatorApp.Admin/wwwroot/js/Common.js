function BlockUI() {
    $.blockUI({
        message: '<img src="/images/Loader.svg" /><br /><span style="font-size: 20px;">Please wait....</span></div>',
        css: { border: 'none', opacity: 1, backgroundColor: 'transparent' },
        overlayCSS: { backgroundColor: '#FFFFFF', opacity: 0.9, cursor: 'wait' }
    });
}

function Logout() {
    $.ajax({
        url: "/Auth/Logout",
        type: "POST",
        data: {}
    }).done(function (result) {
        window.location.href = "/Auth/Login";
    }).fail(function (jqXHR, textStatus, errorThrown) {
        window.location.href = "/Error/500";
    });
    return false;
}

function CreateXhrRequest(uri, postdata) {
    BlockUI();
    var xhr = new XMLHttpRequest();
    xhr.open('POST', uri, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = function () {
        if (this.status === 200) {
            $.unblockUI();
            var filename = "";
            var disposition = xhr.getResponseHeader('Content-Disposition');
            if (disposition && disposition.indexOf('attachment') !== -1) {
                var filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                var matches = filenameRegex.exec(disposition);
                if (matches != null && matches[1]) filename = matches[1].replace(/['"]/g, '');
            }
            var type = xhr.getResponseHeader('Content-Type');
            var blob;
            if (typeof File === 'function') {
                try {
                    blob = new File([this.response], filename, { type: type });
                } catch (e) { /* Edge */ }
            }
            if (typeof blob === 'undefined') {
                blob = new Blob([this.response], { type: type });
            }
            if (typeof window.navigator.msSaveBlob !== 'undefined') {
                // IE workaround for "HTML7007: One or more blob URLs were revoked by closing the blob for which they were created. These URLs will no longer resolve as the data backing the URL has been freed."
                window.navigator.msSaveBlob(blob, filename);
            } else {
                var URL = window.URL || window.webkitURL;
                var downloadUrl = URL.createObjectURL(blob);
                if (filename) {
                    // use HTML5 a[download] attribute to specify filename
                    var a = document.createElement("a");
                    // safari doesn't support this yet
                    if (typeof a.download === 'undefined') {
                        window.location.href = downloadUrl;
                    } else {
                        a.href = downloadUrl;
                        a.download = filename;
                        a.click();
                    }
                } else {
                    window.location.href = downloadUrl;
                }
                setTimeout(function () { URL.revokeObjectURL(downloadUrl); }, 100); // cleanup
            }
        }
        else {
            $.unblockUI();
            swal('Warning', this.statusText, 'warning');
        }
    };
    xhr.setRequestHeader('Content-type', 'application/json');
    xhr.send(JSON.stringify(postdata));
}