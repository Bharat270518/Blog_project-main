const{validateToken} = require("../services/auth");

function checkForAuthCookie(cookieName){
    return(req,res,next) =>{
        const tokenCookieValue = req.cookies[cookieName];
        if(!tokenCookieValue){
            res.locals.currentUser = null;
           return next();
        }
        
        try{
            const userPayload = validateToken(tokenCookieValue);
            req.user = userPayload;
        }catch(error){}
        return next();
    };
}

module.exports ={
    checkForAuthCookie,
}